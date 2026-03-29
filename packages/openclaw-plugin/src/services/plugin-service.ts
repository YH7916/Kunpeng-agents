import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

import { buildReplay, KunpengEngine } from "@kunpeng/core";
import { SqliteBlackboard } from "@kunpeng/core/sqlite";
import { CostOptimizer } from "@kunpeng/core/optimization";
import {
  approvalDecisionInputSchema,
  approvalItemSchema,
  createManualDecisionPayload,
  ensurePublishTargetStartable,
  getLatestArtifact,
  listApprovalsResultSchema,
  listKunpengRunsResultSchema,
  pluginRunRecordSchema,
  resolveManualDecisionPayload,
  startKunpengRunInputSchema,
  startKunpengRunResultSchema,
  type ApprovalDecisionInput,
  type ApprovalItem,
  type ListKunpengRunsResult,
  type PluginRunRecord,
  type StartKunpengRunInput,
  type StartKunpengRunResult,
} from "@kunpeng/shared";

export interface KunpengPluginServiceOptions {
  dataDir: string;
}

function nowStamp(): string {
  return new Date().toISOString().replaceAll(":", "-");
}

function asOptionalText(value: string | undefined): string | undefined {
  return value && value.length > 0 ? value : undefined;
}

export class KunpengPluginService {
  private readonly runsDir: string;
  private readonly registryPath: string;
  private readonly costOptimizer = new CostOptimizer();

  public constructor(private readonly options: KunpengPluginServiceOptions) {
    this.runsDir = join(options.dataDir, "runs");
    this.registryPath = join(options.dataDir, "registry.json");

    mkdirSync(this.runsDir, {
      recursive: true,
    });
  }

  public startRun(input: StartKunpengRunInput): StartKunpengRunResult {
    const parsedInput = startKunpengRunInputSchema.parse(input);
    ensurePublishTargetStartable(parsedInput.publishTargetKey);
    const fileName = `${nowStamp()}-${randomUUID().slice(0, 8)}.db`;
    const dbPath = join(this.runsDir, fileName);
    const blackboard = new SqliteBlackboard(dbPath);

    try {
      const replay = new KunpengEngine({
        blackboard,
      }).runIdea(parsedInput.idea, {
        publishTargetKey: parsedInput.publishTargetKey,
        stopBeforeManualApproval: true,
      });

      const approvalState = this.computeApprovalStateFromReplay(replay);
      const record = pluginRunRecordSchema.parse({
        runId: replay.run.id,
        status: replay.run.status,
        mode: replay.run.mode,
        publishTargetKey: replay.run.publishTargetKey,
        summary: replay.run.summary,
        createdAt: replay.run.createdAt,
        dbPath,
        approvalStatus: approvalState.status,
      });

      const registry = this.readRegistry().filter((item) => item.runId !== record.runId);
      registry.unshift(record);
      this.writeRegistry(registry);

      return startKunpengRunResultSchema.parse({
        runId: replay.run.id,
        status: replay.run.status,
        mode: replay.run.mode,
        publishTargetKey: replay.run.publishTargetKey,
        summary: replay.run.summary,
        artifactCount: replay.artifacts.length,
        eventCount: replay.events.length,
      });
    } finally {
      blackboard.close();
    }
  }

  public listRuns(): ListKunpengRunsResult {
    return listKunpengRunsResultSchema.parse({
      runs: this.readRegistry().map((record) => ({
        ...record,
        approvalStatus: this.getApprovalState(record.runId).status,
      })),
    });
  }

  public getRun(runId: string): PluginRunRecord | undefined {
    const record = this.getRegistryRecord(runId);

    if (!record) {
      return undefined;
    }

    return pluginRunRecordSchema.parse({
      ...record,
      approvalStatus: this.getApprovalState(runId).status,
    });
  }

  public getReplay(runId: string) {
    const record = this.getRegistryRecord(runId);

    if (!record) {
      throw new Error(`Run not found: ${runId}`);
    }

    const blackboard = new SqliteBlackboard(record.dbPath);

    try {
      return buildReplay({
        run: blackboard.getRun(runId),
        artifacts: blackboard.listArtifacts(runId),
        edges: blackboard.listEdges(runId),
        events: blackboard.listEvents(runId),
      });
    } finally {
      blackboard.close();
    }
  }

  public rerun(runId: string): StartKunpengRunResult {
    const replay = this.getReplay(runId);

    return this.startRun({
      idea: replay.run.idea,
      publishTargetKey: replay.run.publishTargetKey,
    });
  }

  public listApprovals() {
    return listApprovalsResultSchema.parse({
      approvals: this.readRegistry()
        .map((record) => this.getApprovalState(record.runId))
        .filter((item) => item.status !== "not_required"),
    });
  }

  public getApprovalState(runId: string): ApprovalItem {
    const replay = this.getReplay(runId);
    return this.computeApprovalStateFromReplay(replay);
  }

  public recordApproval(runId: string, input: ApprovalDecisionInput): ApprovalItem {
    const parsed = approvalDecisionInputSchema.parse(input);
    const record = this.getRegistryRecord(runId);

    if (!record) {
      throw new Error(`Run not found: ${runId}`);
    }

    const blackboard = new SqliteBlackboard(record.dbPath);

    try {
      const replayBeforeDecision = buildReplay({
        run: blackboard.getRun(runId),
        artifacts: blackboard.listArtifacts(runId),
        edges: blackboard.listEdges(runId),
        events: blackboard.listEvents(runId),
      });
      const currentApprovalState = this.computeApprovalStateFromReplay(replayBeforeDecision);

      if (replayBeforeDecision.run.status !== "awaiting_approval") {
        throw new Error(`Run ${runId} is not awaiting manual approval.`);
      }

      if (currentApprovalState.status !== "pending") {
        throw new Error(`Run ${runId} already has a recorded manual decision.`);
      }

      const publishAction = blackboard.getLatestArtifact(runId, "publish_action");

      if (!publishAction || publishAction.status !== "approved") {
        throw new Error(`Run ${runId} does not have an approved publish_action to review.`);
      }

      const decision = blackboard.createArtifact({
        runId,
        type: "decision",
        status: parsed.verdict,
        producer: "user",
        title: parsed.verdict === "approved" ? "Manual Approval" : "Manual Rejection",
        parents: [publishAction.id],
        payload: createManualDecisionPayload({
          verdict: parsed.verdict,
          reviewer: parsed.reviewer,
          notes: asOptionalText(parsed.notes),
          targetArtifactId: publishAction.id,
        }),
      });

      blackboard.linkArtifacts(runId, publishAction.id, decision.id, "reviews");
      blackboard.recordEvent({
        runId,
        type: "approval.recorded",
        actor: "user",
        artifactId: decision.id,
        payload: {
          verdict: parsed.verdict,
          reviewer: parsed.reviewer,
          notes: asOptionalText(parsed.notes),
        },
      });

      const replay = new KunpengEngine({
        blackboard,
      }).finalizeManualDecision(runId);
      const approvalState = this.computeApprovalStateFromReplay(replay);
      this.refreshRunRecord(record.runId, {
        status: replay.run.status,
        mode: replay.run.mode,
        summary: replay.run.summary,
        approvalStatus: approvalState.status,
      });

      return approvalState;
    } finally {
      blackboard.close();
    }
  }

  public getHealth() {
    const registry = this.readRegistry();

    return {
      ok: true,
      dataDir: this.options.dataDir,
      runCount: registry.length,
      pendingApprovals: this.listApprovals().approvals.filter((item) => item.status === "pending").length,
      costSummary: this.costOptimizer.getSummary(),
    };
  }

  public optimizePrompt(prompt: string) {
    const tokens = Math.ceil(prompt.length / 4);
    return this.costOptimizer.optimize(prompt, tokens);
  }

  private readRegistry(): PluginRunRecord[] {
    if (!existsSync(this.registryPath)) {
      return [];
    }

    const raw = readFileSync(this.registryPath, "utf8");
    const json = JSON.parse(raw) as unknown;
    return listKunpengRunsResultSchema.parse({
      runs: json,
    }).runs;
  }

  private writeRegistry(records: PluginRunRecord[]): void {
    writeFileSync(this.registryPath, JSON.stringify(records, null, 2));
  }

  private getRegistryRecord(runId: string): PluginRunRecord | undefined {
    return this.readRegistry().find((record) => record.runId === runId);
  }

  private refreshApprovalStatus(runId: string, approvalStatus: ApprovalItem["status"]): void {
    this.refreshRunRecord(runId, {
      approvalStatus,
    });
  }

  private refreshRunRecord(
    runId: string,
    patch: Partial<Pick<PluginRunRecord, "approvalStatus" | "mode" | "status" | "summary">>,
  ): void {
    const registry = this.readRegistry().map((record) =>
      record.runId === runId ? pluginRunRecordSchema.parse({ ...record, ...patch }) : record,
    );
    this.writeRegistry(registry);
  }

  private computeApprovalStateFromReplay(replay: ReturnType<KunpengPluginService["getReplay"]>): ApprovalItem {
    const publishAction = getLatestArtifact(replay.artifacts, "publish_action");

    if (!publishAction || publishAction.status !== "approved") {
      return approvalItemSchema.parse({
        runId: replay.run.id,
        status: "not_required",
      });
    }

    const decision = replay.artifacts
      .filter(
        (artifact) =>
          artifact.type === "decision" &&
          artifact.parents.includes(publishAction.id) &&
          (artifact.status === "approved" || artifact.status === "rejected"),
      )
      .at(-1);

    if (!decision) {
      return approvalItemSchema.parse({
        runId: replay.run.id,
        status: "pending",
        publishActionId: publishAction.id,
      });
    }

    const decisionPayload = resolveManualDecisionPayload(decision.payload);

    return approvalItemSchema.parse({
      runId: replay.run.id,
      status: decision.status,
      publishActionId: publishAction.id,
      reviewer: decisionPayload.reviewer,
      notes: decisionPayload.notes,
      decidedAt: decision.createdAt,
    });
  }
}
