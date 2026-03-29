import type { LeadWing } from "@kunpeng/shared";

import { executePlannedAction } from "../execution/actors.js";
import { LeadElectionEngine, type LeadElectionResult } from "../coordination/lead-election.js";
import { ModeCoordinator, type ModeSignals } from "../coordination/mode-machine.js";
import { GateManager } from "../coordination/gate-manager.js";
import { TerminationManager, type TerminationPolicy } from "../coordination/termination.js";
import { RoutingEngine } from "../execution/router.js";
import { buildReplay, type ReplayPayload } from "../replay/build-replay.js";
import { InMemoryBlackboard, type Blackboard } from "../runtime/blackboard.js";
import { ContextManager } from "../runtime/context-manager.js";
import { MetricsCollector } from "../observability/metrics.js";
import { finalizeApprovedRun, finalizeRejectedRun } from "./run-finalizer.js";

function readString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function collectModeSignals(blackboard: Blackboard, runId: string): ModeSignals {
  const artifacts = blackboard.listArtifacts(runId);
  const edges = blackboard.listEdges(runId);
  const artifactCount = Math.max(artifacts.length, 1);
  const produceById = new Map(artifacts.map((artifact) => [artifact.id, artifact.producer]));

  const dependencyDensity = Number((edges.length / artifactCount).toFixed(2));
  const crossAgentHandoffs = edges.filter((edge) => {
    const fromProducer = produceById.get(edge.fromArtifactId);
    const toProducer = produceById.get(edge.toArtifactId);
    return Boolean(fromProducer && toProducer && fromProducer !== toProducer);
  }).length;
  const reworkOpen = artifacts.filter(
    (artifact) =>
      artifact.status === "rejected" && (artifact.type === "spec" || artifact.type === "critique"),
  ).length;
  const launchPack = blackboard.getLatestArtifact(runId, "launch_pack");
  const publishAction = blackboard.getLatestArtifact(runId, "publish_action");
  const runSummary = blackboard.getLatestArtifact(runId, "run_summary");

  return {
    dependencyDensity,
    crossAgentHandoffs,
    reworkOpen,
    externalActionPending:
      launchPack?.status === "approved" && publishAction?.status !== "approved",
    publishApproved: publishAction?.status === "approved",
    summaryWritten: Boolean(runSummary),
  };
}

export interface KunpengEngineOptions {
  blackboard?: Blackboard;
  blackboardFactory?: (() => Blackboard) | undefined;
  terminationPolicy?: Partial<TerminationPolicy>;
}

export interface RunIdeaOptions {
  publishTargetKey?: string | undefined;
  stopBeforeManualApproval?: boolean | undefined;
}

export class KunpengEngine {
  private readonly routingEngine = new RoutingEngine();
  private readonly leadElectionEngine = new LeadElectionEngine();
  private readonly gateManager = new GateManager();
  private readonly terminationManager: TerminationManager;
  private readonly contextManager = new ContextManager();
  private readonly metricsCollector = new MetricsCollector();

  public constructor(private readonly options: KunpengEngineOptions = {}) {
    this.terminationManager = new TerminationManager(options.terminationPolicy ?? {});
  }

  public getGateManager(): GateManager {
    return this.gateManager;
  }

  public getMetrics() {
    return this.metricsCollector.getAllClawMetrics();
  }

  public runIdea(idea: string, runOptions: RunIdeaOptions = {}): ReplayPayload {
    const blackboard =
      this.options.blackboard ?? this.options.blackboardFactory?.() ?? new InMemoryBlackboard();
    const modeCoordinator = new ModeCoordinator();
    const run = blackboard.createRun({
      idea,
      publishTargetKey: runOptions.publishTargetKey,
    });

    const ideaArtifact = blackboard.createArtifact({
      runId: run.id,
      type: "idea",
      status: "approved",
      producer: "user",
      title: "User Idea",
      payload: {
        idea,
        publishTargetKey: run.publishTargetKey,
      },
    });

    blackboard.recordEvent({
      runId: run.id,
      type: "action.executed",
      actor: "user",
      artifactId: ideaArtifact.id,
      payload: {
        kind: "submit-idea",
      },
    });

    let modeEnteredAt = new Date().toISOString();
    let currentMode = blackboard.getRun(run.id).mode;

    for (let tick = 1; tick <= 40; tick += 1) {
      const signals = collectModeSignals(blackboard, run.id);
      const modeTransition = modeCoordinator.update(signals);

      if (modeTransition) {
        blackboard.updateRun(run.id, {
          mode: modeTransition.to,
          summary: modeTransition.reason,
        });
        blackboard.recordEvent({
          runId: run.id,
          type: "mode.changed",
          actor: "system",
          payload: {
            ...modeTransition,
          },
        });
        currentMode = modeTransition.to;
        modeEnteredAt = new Date().toISOString();
      }

      const events = blackboard.listEvents(run.id);
      const termination = this.terminationManager.check(
        run.createdAt,
        events.length,
        currentMode,
        modeEnteredAt,
      );

      if (termination.shouldTerminate) {
        blackboard.updateRun(run.id, {
          status: "failed",
          summary: termination.message ?? "Run terminated by policy.",
        });
        throw new Error(`Run terminated: ${termination.message ?? termination.reason}`);
      }

      const currentRun = blackboard.getRun(run.id);
      const leadResult = this.leadElectionEngine.evaluate({
        mode: currentRun.mode,
        artifacts: blackboard.listArtifacts(run.id),
        edges: blackboard.listEdges(run.id),
        activeLeadWing: currentRun.activeLeadWing,
        tick,
        reworkOpen: signals.reworkOpen,
        externalActionPending: signals.externalActionPending,
      });

      this.applyLeadElection(blackboard, run.id, leadResult);

      const freshRun = blackboard.getRun(run.id);
      const plannedAction = this.routingEngine.planNextAction({
        run: freshRun,
        artifacts: blackboard.listArtifacts(run.id),
        events: blackboard.listEvents(run.id),
        scoutNotes: blackboard.getScoutNotes(run.id),
        activeLeadWing: freshRun.activeLeadWing,
      });

      if (!plannedAction) {
        if (blackboard.getLatestArtifact(run.id, "run_summary")) {
          break;
        }

        throw new Error("Workflow stalled before producing run_summary.");
      }

      blackboard.recordEvent({
        runId: run.id,
        type: "action.planned",
        actor: plannedAction.actor,
        artifactId: plannedAction.targetArtifactId,
        payload: {
          kind: plannedAction.kind,
          reason: plannedAction.reason,
          chosenByLead: plannedAction.chosenByLead,
          leadActor: freshRun.activeLeadWing?.agentId,
        },
      });

      const taskStart = Date.now();
      executePlannedAction({
        blackboard,
        runId: run.id,
        action: plannedAction,
      });
      this.metricsCollector.recordTask(plannedAction.actor, Date.now() - taskStart, true);

      // Check if any gated artifact was just created/updated
      for (const gatedType of ["publish_action", "launch_pack"] as const) {
        const artifact = blackboard.getLatestArtifact(run.id, gatedType);
        if (artifact && artifact.status === "approved") {
          const existingGates = this.gateManager.listGates(run.id);
          const alreadyGated = existingGates.some((g) => g.artifactId === artifact.id);
          if (!alreadyGated) {
            const gateType = this.gateManager.requiresGate(gatedType)!;
            const gate = this.gateManager.createGate(run.id, artifact.id, gateType);
            blackboard.recordEvent({
              runId: run.id,
              type: "gate.checked",
              actor: "system",
              artifactId: artifact.id,
              payload: { gateId: gate.id, gateType, status: gate.status },
            });
          }
        }
      }

      if (runOptions.stopBeforeManualApproval) {
        const publishAction = blackboard.getLatestArtifact(run.id, "publish_action");
        const runSummary = blackboard.getLatestArtifact(run.id, "run_summary");

        if (publishAction?.status === "approved" && !runSummary) {
          this.pauseForManualApproval(blackboard, run.id, publishAction.id);

          const allArtifacts = blackboard.listArtifacts(run.id);
          this.contextManager.buildWindow(allArtifacts);

          return buildReplay({
            run: blackboard.getRun(run.id),
            artifacts: allArtifacts,
            edges: blackboard.listEdges(run.id),
            events: blackboard.listEvents(run.id),
          });
        }
      }

      const runSummary = blackboard.getLatestArtifact(run.id, "run_summary");

      if (runSummary) {
        const allArtifacts = blackboard.listArtifacts(run.id);
        this.contextManager.buildWindow(allArtifacts);

        return buildReplay({
          run: blackboard.getRun(run.id),
          artifacts: allArtifacts,
          edges: blackboard.listEdges(run.id),
          events: blackboard.listEvents(run.id),
        });
      }
    }

    throw new Error("Workflow exceeded safety limit before completion.");
  }

  public finalizeManualDecision(runId: string): ReplayPayload {
    const blackboard = this.options.blackboard ?? this.options.blackboardFactory?.();

    if (!blackboard) {
      throw new Error("KunpengEngine.finalizeManualDecision requires a persistent blackboard.");
    }

    const run = blackboard.getRun(runId);

    if (run.status !== "awaiting_approval") {
      throw new Error(`Run ${runId} is not waiting for manual approval.`);
    }

    const publishAction = blackboard.getLatestArtifact(runId, "publish_action");

    if (!publishAction || publishAction.status !== "approved") {
      throw new Error(`Run ${runId} does not have an approved publish_action to finalize.`);
    }

    const decision = blackboard
      .getArtifactsByType(runId, "decision")
      .filter(
        (artifact) =>
          artifact.parents.includes(publishAction.id) &&
          (artifact.status === "approved" || artifact.status === "rejected"),
      )
      .at(-1);

    if (!decision) {
      throw new Error(`Run ${runId} has no recorded manual decision to finalize.`);
    }

    if (decision.status === "approved") {
      finalizeApprovedRun(
        blackboard,
        runId,
        decision.id,
        "本轮 run 在自动 gate 通过后获得人工批准，最终进入 Roost 并完成归档。",
      );
    } else {
      finalizeRejectedRun(
        blackboard,
        runId,
        decision.id,
        "本轮 run 虽通过自动 gate，但被人工审批拒绝，对外发布被终止并归档为 failed。",
      );
    }

    return buildReplay({
      run: blackboard.getRun(runId),
      artifacts: blackboard.listArtifacts(runId),
      edges: blackboard.listEdges(runId),
      events: blackboard.listEvents(runId),
    });
  }

  private applyLeadElection(
    blackboard: Blackboard,
    runId: string,
    result: LeadElectionResult,
  ): void {
    const currentRun = blackboard.getRun(runId);

    if (result.transition?.kind === "demote" && result.transition.previousLead) {
      blackboard.recordEvent({
        runId,
        type: "lead.demoted",
        actor: "system",
        payload: {
          agentId: result.transition.previousLead.agentId,
          reason: result.transition.reason,
        },
      });
      blackboard.updateRun(runId, {
        activeLeadWing: null,
      });
      return;
    }

    if (result.transition?.kind === "promote" && result.transition.nextLead) {
      this.promoteLead(blackboard, runId, result.transition.nextLead, result.transition.reason);
      return;
    }

    if (
      result.transition?.kind === "switch" &&
      result.transition.previousLead &&
      result.transition.nextLead
    ) {
      blackboard.recordEvent({
        runId,
        type: "lead.demoted",
        actor: "system",
        payload: {
          agentId: result.transition.previousLead.agentId,
          reason: "A better-scoring lead candidate displaced the current lead.",
        },
      });
      this.promoteLead(blackboard, runId, result.transition.nextLead, result.transition.reason);
      return;
    }

    if (
      result.nextLead &&
      currentRun.activeLeadWing &&
      result.nextLead.agentId === currentRun.activeLeadWing.agentId
    ) {
      blackboard.updateRun(runId, {
        activeLeadWing: result.nextLead,
      });
    }
  }

  private promoteLead(
    blackboard: Blackboard,
    runId: string,
    leadWing: LeadWing,
    reason: string,
  ): void {
    blackboard.updateRun(runId, {
      activeLeadWing: leadWing,
    });
    blackboard.recordEvent({
      runId,
      type: "lead.promoted",
      actor: "system",
      payload: {
        agentId: leadWing.agentId,
        score: leadWing.score,
        reasons: leadWing.reasons,
        reason,
      },
    });
  }

  private demoteLeadIfPresent(blackboard: Blackboard, runId: string, reason: string): void {
    const run = blackboard.getRun(runId);

    if (!run.activeLeadWing) {
      return;
    }

    blackboard.recordEvent({
      runId,
      type: "lead.demoted",
      actor: "system",
      payload: {
        agentId: run.activeLeadWing.agentId,
        reason,
      },
    });
    blackboard.updateRun(runId, {
      activeLeadWing: null,
    });
  }

  private pauseForManualApproval(
    blackboard: Blackboard,
    runId: string,
    publishActionId: string,
  ): void {
    const run = blackboard.getRun(runId);

    if (run.status === "awaiting_approval") {
      return;
    }

    blackboard.updateRun(runId, {
      status: "awaiting_approval",
      summary: "Publish action 已通过自动 gate，等待人工审批。",
    });
    blackboard.recordEvent({
      runId,
      type: "approval.requested",
      actor: "system",
      artifactId: publishActionId,
      payload: {
        publishActionId,
      },
    });
  }
}
