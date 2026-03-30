import type { Artifact, ArtifactEdge, LeadWing } from "@kunpeng/shared";

import type { AgentCapability, RegisteredAgent } from "./agent-capability.js";
import { DependencyGraph, type ArtifactNode } from "./dependency-graph.js";
import { LeadElectionEngine, type LeadElectionResult } from "./lead-election.js";
import { ModeCoordinator, type ModeSignals } from "./mode-machine.js";
import { ShapeEngine, type CoordinationFocus, type ShapeDirective, type ShapeHint } from "./shape-engine.js";

export interface CoordinationBroadcast {
  currentForm: "kun" | "peng" | "roost";
  leadWing?: LeadWing | undefined;
  coordinationFocus?: CoordinationFocus;
  shapeDirective: ShapeDirective;
  electionResult: LeadElectionResult;
  suggestedActions: SuggestedAction[];
}

export type SuggestedAction = ShapeHint;

export interface PressureSignals {
  reworkOpen: number;
  externalActionPending: boolean;
}

export class KunpengCoordinator {
  private agents = new Map<string, RegisteredAgent>();
  private graph = new DependencyGraph();
  private modeCoordinator = new ModeCoordinator();
  private leadElectionEngine = new LeadElectionEngine();
  private shapeEngine = new ShapeEngine();
  private tickCount = 0;

  registerAgent(capability: AgentCapability): void {
    this.agents.set(capability.id, {
      capability,
      registeredAt: new Date().toISOString(),
    });
  }

  unregisterAgent(id: string): void {
    this.agents.delete(id);
  }

  addArtifact(artifact: ArtifactNode): void {
    this.graph.addArtifact(artifact);
  }

  getArtifactNodes(): ArtifactNode[] {
    return this.graph.getNodes();
  }

  tick(pressure: PressureSignals): CoordinationBroadcast {
    this.tickCount++;
    const nodes = this.graph.getNodes();

    const modeSignals: ModeSignals = {
      dependencyDensity: nodes.length > 0 ? this.graph.getEdges().length / nodes.length : 0,
      crossAgentHandoffs: this.countCrossAgentHandoffs(),
      reworkOpen: pressure.reworkOpen,
      externalActionPending: pressure.externalActionPending,
      publishApproved: false,
      summaryWritten: false,
    };

    this.modeCoordinator.update(modeSignals);
    const currentForm = this.modeCoordinator.getMode();

    const artifacts: Artifact[] = nodes.map(n => ({
      id: n.id,
      type: "task" as Artifact["type"],
      producer: "system" as Artifact["producer"],
      status: n.status === "pending" ? "created" : n.status === "approved" ? "approved" : "rejected",
      runId: "distributed",
      title: n.id,
      payload: {},
      parents: n.dependencies,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const edges: ArtifactEdge[] = this.graph.getEdges().map(([from, to], i) => ({
      id: `edge_${i}`,
      runId: "distributed",
      fromArtifactId: from,
      toArtifactId: to,
      edgeType: "derives" as const,
      createdAt: new Date().toISOString(),
    }));

    const electionResult = this.leadElectionEngine.evaluate({
      mode: currentForm,
      artifacts,
      edges,
      tick: this.tickCount,
      reworkOpen: pressure.reworkOpen,
      externalActionPending: pressure.externalActionPending,
    });

    const shapeDirective = this.shapeEngine.evaluate({
      mode: currentForm,
      artifacts,
      edges,
      signals: modeSignals,
    });

    return {
      currentForm,
      shapeDirective,
      electionResult,
      suggestedActions: shapeDirective.hints,
      ...(electionResult.nextLead ? { leadWing: electionResult.nextLead } : {}),
      ...(shapeDirective.focus ? { coordinationFocus: shapeDirective.focus } : {}),
    };
  }

  private countCrossAgentHandoffs(): number {
    const nodes = this.graph.getNodes();
    const producerById = new Map(nodes.map(n => [n.id, n.producer]));
    return this.graph.getEdges().filter(([from, to]) => {
      return producerById.get(from) !== producerById.get(to);
    }).length;
  }
}
