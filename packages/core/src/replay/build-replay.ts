import type { Artifact, ArtifactEdge, LeadWing, Mode, Run, SystemEvent } from "@kunpeng/shared";

export interface TimelineEntry {
  at: string;
  actor: string;
  summary: string;
}

export interface ReplayPayload {
  run: Run;
  artifacts: Artifact[];
  edges: ArtifactEdge[];
  events: SystemEvent[];
  timeline: TimelineEntry[];
  modeJourney: Mode[];
  leadHistory: LeadWing[];
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function summarizeEvent(event: SystemEvent): string {
  switch (event.type) {
    case "run.started":
      return "收到用户 idea，run 启动。";
    case "approval.requested":
      return "自动 gate 已通过，等待人工审批。";
    case "artifact.created":
      return `${asString(event.payload.artifactType) ?? "artifact"} 已创建。`;
    case "artifact.updated":
      return `${asString(event.payload.artifactType) ?? "artifact"} 已更新。`;
    case "artifact.approved":
      return `${asString(event.payload.artifactType) ?? "artifact"} 已通过。`;
    case "artifact.rejected":
      return `${asString(event.payload.artifactType) ?? "artifact"} 被打回。`;
    case "mode.changed":
      return `${asString(event.payload.from)} -> ${asString(event.payload.to)}。`;
    case "shape.updated":
      return `系统协调策略已切换到 ${asString(event.payload.priority) ?? "unknown"}。`;
    case "lead.promoted":
      return `${asString(event.payload.agentId)} 成为领翼。`;
    case "lead.demoted":
      return `${asString(event.payload.agentId)} 退场。`;
    case "gate.checked":
      return `${asString(event.payload.gateName)} 完成校验。`;
    case "approval.recorded":
      return `人工审批已记录：${asString(event.payload.verdict) ?? "unknown"}。`;
    case "action.planned":
      return `${asString(event.payload.kind) ?? "action"} 已进入调度。`;
    case "action.executed":
      return `${asString(event.payload.kind) ?? "action"} 已执行。`;
    case "run.completed":
      return "run 完成并进入归档。";
    case "run.failed":
      return "run 因人工审批拒绝而归档为 failed。";
    default:
      return event.type;
  }
}

export function buildReplay(input: {
  run: Run;
  artifacts: Artifact[];
  edges: ArtifactEdge[];
  events: SystemEvent[];
}): ReplayPayload {
  const modeJourney: Mode[] = ["kun"];

  for (const event of input.events) {
    if (event.type !== "mode.changed") {
      continue;
    }

    const to = asString(event.payload.to);

    if ((to === "kun" || to === "peng" || to === "roost") && modeJourney.at(-1) !== to) {
      modeJourney.push(to);
    }
  }

  const leadHistory = input.events
    .filter((event) => event.type === "lead.promoted")
    .map((event) => ({
      agentId: asString(event.payload.agentId) ?? "composer",
      score:
        typeof event.payload.score === "number"
          ? event.payload.score
          : Number(event.payload.score ?? 0),
      reasons: Array.isArray(event.payload.reasons)
        ? event.payload.reasons.filter((value: unknown): value is string => typeof value === "string")
        : ["Composite score triggered promotion."],
      promotedAt: event.createdAt,
    })) as LeadWing[];

  return {
    run: input.run,
    artifacts: input.artifacts,
    edges: input.edges,
    events: input.events,
    timeline: input.events.map((event) => ({
      at: event.createdAt,
      actor: event.actor,
      summary: summarizeEvent(event),
    })),
    modeJourney,
    leadHistory,
  };
}
