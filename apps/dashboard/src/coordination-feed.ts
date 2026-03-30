import type { CoordinationEnvelope } from "@kunpeng/shared";

import type {
  ArtifactFlowItem,
  BridgeArtifactDetail,
  ClawHealth,
  DashboardState,
  MissionRun,
} from "./app.js";

function summarizeFocus(envelope: CoordinationEnvelope): string {
  const focus = envelope.payload.coordinationFocus;
  if (!focus) {
    return "系统保持分散协同，等待新的关键路径收束。";
  }

  return `${focus.target}: ${focus.reason}`;
}

function mapHints(envelope: CoordinationEnvelope): string[] {
  if (envelope.payload.suggestedActions.length === 0) {
    return ["当前没有新的协调提示，系统保持现有形态。"];
  }

  return envelope.payload.suggestedActions.map((hint) => {
    return `${hint.agentId} -> ${hint.action} (优先级 ${hint.priority.toFixed(1)})`;
  });
}

function mapClaws(envelope: CoordinationEnvelope): ClawHealth[] {
  return envelope.payload.electionResult.evaluations.map((evaluation) => ({
    id: evaluation.agentId,
    role: evaluation.reasons[0] ?? "外部执行节点",
    health:
      evaluation.agentId === envelope.payload.shapeDirective.preferredActor
        ? "busy"
        : evaluation.score >= 1
          ? "healthy"
          : "degraded",
    throughput: `score ${evaluation.score.toFixed(1)}`,
  }));
}

function mapArtifactFlow(envelope: CoordinationEnvelope): ArtifactFlowItem[] {
  if (envelope.payload.artifacts.length > 0) {
    return envelope.payload.artifacts.map((artifact) => ({
      id: artifact.id,
      type: artifact.type,
      producer: artifact.producer,
      state:
        artifact.status === "rejected"
          ? "blocked"
          : artifact.status === "pending"
            ? "moving"
            : "settled",
    }));
  }

  return envelope.payload.suggestedActions.map((hint, index) => ({
    id: `${hint.agentId}-${index}`,
    type: hint.action,
    producer: hint.agentId,
    state: envelope.payload.currentForm === "roost" ? "settled" : "moving",
  }));
}

function mapBridgeArtifacts(envelope: CoordinationEnvelope): BridgeArtifactDetail[] {
  return envelope.payload.artifacts.map((artifact) => ({
    id: artifact.id,
    type: artifact.type,
    producer: artifact.producer,
    status: artifact.status,
    preview:
      typeof artifact.payload.content === "string"
        ? artifact.payload.content
        : typeof artifact.payload.status === "string"
          ? artifact.payload.status
          : JSON.stringify(artifact.payload),
  }));
}

function upsertLiveRun(runs: MissionRun[], envelope: CoordinationEnvelope): MissionRun[] {
  const liveRun: MissionRun = {
    id: "live-coordination",
    title: "实时协调视图",
    summary: summarizeFocus(envelope),
    status: envelope.payload.currentForm === "roost" ? "completed" : "active",
    form: envelope.payload.currentForm,
    urgency: envelope.payload.currentForm === "peng" ? "critical" : "high",
    updatedAt: envelope.meta.timestamp,
    artifacts: envelope.payload.suggestedActions.length,
    hints: envelope.payload.suggestedActions.map((hint) => `${hint.agentId} -> ${hint.action}`),
  };

  const rest = runs.filter((run) => run.id !== liveRun.id);
  return [liveRun, ...rest];
}

export function applyCoordinationEnvelope(
  current: DashboardState,
  envelope: CoordinationEnvelope,
): DashboardState {
  return {
    ...current,
    selectedRunId: "live-coordination",
    activeFormFilter: "all",
    runs: upsertLiveRun(current.runs, envelope),
    consoleHints: mapHints(envelope),
    claws: mapClaws(envelope),
    artifactFlow: mapArtifactFlow(envelope),
    bridgeArtifacts: mapBridgeArtifacts(envelope),
  };
}

export function connectCoordinationFeed(
  url: string,
  onEnvelope: (envelope: CoordinationEnvelope) => void,
): () => void {
  const socket = new WebSocket(url);

  socket.addEventListener("message", (event) => {
    const parsed = JSON.parse(String(event.data)) as CoordinationEnvelope;
    if (parsed.type === "coordination") {
      onEnvelope(parsed);
    }
  });

  return () => socket.close();
}
