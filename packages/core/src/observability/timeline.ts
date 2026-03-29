import { randomUUID } from "node:crypto";
import type { SystemEvent } from "@kunpeng/shared";
import type { Gate } from "../coordination/gate-manager.js";

export type TimelineEventType =
  | "artifact_created"
  | "artifact_updated"
  | "phase_changed"
  | "gate_created"
  | "gate_decided"
  | "run_started"
  | "run_completed"
  | "error";

export interface TimelineEvent {
  id: string;
  runId: string;
  type: TimelineEventType;
  timestamp: string;
  actor?: string;
  artifactId?: string;
  gateId?: string;
  fromPhase?: string;
  toPhase?: string;
  summary: string;
}

const EVENT_TYPE_MAP: Partial<Record<SystemEvent["type"], TimelineEventType>> = {
  "run.started": "run_started",
  "run.completed": "run_completed",
  "run.failed": "error",
  "artifact.created": "artifact_created",
  "artifact.updated": "artifact_updated",
  "artifact.approved": "artifact_updated",
  "artifact.rejected": "artifact_updated",
  "mode.changed": "phase_changed",
};

export class TimelineBuilder {
  fromEvents(events: SystemEvent[]): TimelineEvent[] {
    const timeline: TimelineEvent[] = [];

    for (const event of events) {
      const type = EVENT_TYPE_MAP[event.type];
      if (!type) continue;

      const entry: TimelineEvent = {
        id: `tl_${randomUUID().slice(0, 8)}`,
        runId: event.runId,
        type,
        timestamp: event.createdAt,
        summary: this.buildSummary(event),
        ...(event.actor !== undefined && { actor: event.actor }),
        ...(event.artifactId !== undefined && { artifactId: event.artifactId }),
        ...(event.type === "mode.changed" && event.payload["from"] !== undefined && { fromPhase: event.payload["from"] as string }),
        ...(event.type === "mode.changed" && event.payload["to"] !== undefined && { toPhase: event.payload["to"] as string }),
      };

      timeline.push(entry);
    }

    return timeline.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  appendGateEvents(timeline: TimelineEvent[], gates: Gate[]): TimelineEvent[] {
    const gateEvents: TimelineEvent[] = [];

    for (const gate of gates) {
      gateEvents.push({
        id: `tl_${randomUUID().slice(0, 8)}`,
        runId: gate.runId,
        type: "gate_created",
        timestamp: gate.createdAt,
        gateId: gate.id,
        summary: `Gate created: ${gate.type} for artifact ${gate.artifactId}`,
      });

      if (gate.decidedAt) {
        gateEvents.push({
          id: `tl_${randomUUID().slice(0, 8)}`,
          runId: gate.runId,
          type: "gate_decided",
          timestamp: gate.decidedAt,
          gateId: gate.id,
          summary: `Gate ${gate.status}: ${gate.reason ?? "no reason"}`,
          ...(gate.decidedBy !== undefined && { actor: gate.decidedBy }),
        });
      }
    }

    return [...timeline, ...gateEvents].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  private buildSummary(event: SystemEvent): string {
    switch (event.type) {
      case "run.started": return "Run started";
      case "run.completed": return "Run completed";
      case "run.failed": return `Run failed: ${event.payload["reason"] ?? "unknown"}`;
      case "artifact.created": return `Artifact created by ${event.actor}`;
      case "artifact.updated": return `Artifact updated`;
      case "artifact.approved": return `Artifact approved by ${event.actor}`;
      case "artifact.rejected": return `Artifact rejected by ${event.actor}`;
      case "mode.changed": return `Phase changed: ${event.payload["from"]} → ${event.payload["to"]}`;
      default: return event.type;
    }
  }
}
