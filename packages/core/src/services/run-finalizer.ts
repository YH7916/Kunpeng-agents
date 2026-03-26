import type { Blackboard } from "../runtime/blackboard.js";

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function buildJourneySnapshot(blackboard: Blackboard, runId: string): {
  leadJourney: string[];
  modeJourney: string[];
} {
  const events = blackboard.listEvents(runId);

  const modeJourney = events
    .filter((event) => event.type === "mode.changed")
    .map((event) => readString(event.payload.to))
    .filter((value): value is string => Boolean(value));

  const leadJourney = events
    .filter((event) => event.type === "lead.promoted")
    .map((event) => readString(event.payload.agentId))
    .filter((value): value is string => Boolean(value));

  return {
    leadJourney,
    modeJourney,
  };
}

function moveRunToRoost(blackboard: Blackboard, runId: string, reason: string): void {
  const run = blackboard.getRun(runId);

  if (run.mode !== "roost") {
    blackboard.updateRun(runId, {
      mode: "roost",
      summary: reason,
    });
    blackboard.recordEvent({
      runId,
      type: "mode.changed",
      actor: "system",
      payload: {
        from: run.mode,
        to: "roost",
        reason,
      },
    });
  }

  const refreshedRun = blackboard.getRun(runId);

  if (!refreshedRun.activeLeadWing) {
    return;
  }

  blackboard.recordEvent({
    runId,
    type: "lead.demoted",
    actor: "system",
    payload: {
      agentId: refreshedRun.activeLeadWing.agentId,
      reason,
    },
  });
  blackboard.updateRun(runId, {
    activeLeadWing: null,
  });
}

function createRunSummary(
  blackboard: Blackboard,
  runId: string,
  parentArtifactId: string,
  title: string,
  summaryText: string,
  replayHint: string,
): string {
  const run = blackboard.getRun(runId);
  const artifacts = blackboard.listArtifacts(runId);
  const { leadJourney, modeJourney } = buildJourneySnapshot(blackboard, runId);

  const summary = blackboard.createArtifact({
    runId,
    type: "run_summary",
    status: "approved",
    producer: "archivist",
    title,
    parents: [parentArtifactId],
    payload: {
      summary: summaryText,
      modeJourney: ["kun", ...modeJourney],
      leadJourney,
      deliverables: artifacts
        .filter((artifact) => artifact.type !== "idea")
        .map((artifact) => `${artifact.type}@v${artifact.version}`),
      finalMode: run.mode,
      replayHint,
    },
  });

  blackboard.linkArtifacts(runId, parentArtifactId, summary.id, "derives");
  blackboard.recordEvent({
    runId,
    type: "action.executed",
    actor: "archivist",
    artifactId: summary.id,
    payload: {
      kind: "write-summary",
      artifactType: "run_summary",
    },
  });

  return summary.id;
}

export function finalizeApprovedRun(
  blackboard: Blackboard,
  runId: string,
  parentArtifactId: string,
  summaryText: string,
): void {
  moveRunToRoost(blackboard, runId, "人工审批通过，run 进入 Roost 并归档。");
  const summaryId = createRunSummary(
    blackboard,
    runId,
    parentArtifactId,
    "Run Summary",
    summaryText,
    "重点关注 publish_action 通过自动 gate 后，系统如何等待并吸收人工审批结果。",
  );

  blackboard.updateRun(runId, {
    status: "completed",
    summary: summaryText,
  });
  blackboard.recordEvent({
    runId,
    type: "run.completed",
    actor: "system",
    artifactId: summaryId,
    payload: {
      summary: summaryText,
    },
  });
}

export function finalizeRejectedRun(
  blackboard: Blackboard,
  runId: string,
  parentArtifactId: string,
  summaryText: string,
): void {
  moveRunToRoost(blackboard, runId, "人工审批拒绝发布，run 进入 Roost 并归档为 failed。");
  const summaryId = createRunSummary(
    blackboard,
    runId,
    parentArtifactId,
    "Rejected Run Summary",
    summaryText,
    "重点关注 publish_action 已通过自动 gate，但人工审批仍可终止对外动作。",
  );

  blackboard.updateRun(runId, {
    status: "failed",
    summary: summaryText,
  });
  blackboard.recordEvent({
    runId,
    type: "run.failed",
    actor: "system",
    artifactId: summaryId,
    payload: {
      summary: summaryText,
    },
  });
}
