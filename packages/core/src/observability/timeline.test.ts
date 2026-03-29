import { describe, it, expect } from "vitest";
import { TimelineBuilder } from "./timeline.js";
import type { SystemEvent } from "@kunpeng/shared";
import type { Gate } from "../coordination/gate-manager.js";

function makeEvent(runId: string, type: SystemEvent["type"], payload: Record<string, unknown> = {}): SystemEvent {
  return {
    id: `evt_${Math.random().toString(36).slice(2)}`,
    runId,
    type,
    actor: "user",
    artifactId: "a1",
    payload,
    createdAt: new Date().toISOString(),
  };
}

describe("TimelineBuilder", () => {
  const builder = new TimelineBuilder();

  it("converts run.started event", () => {
    const events = [makeEvent("run1", "run.started")];
    const timeline = builder.fromEvents(events);
    expect(timeline).toHaveLength(1);
    expect(timeline[0]!.type).toBe("run_started");
    expect(timeline[0]!.summary).toBe("Run started");
  });

  it("converts artifact.created event", () => {
    const events = [makeEvent("run1", "artifact.created")];
    const timeline = builder.fromEvents(events);
    expect(timeline[0]!.type).toBe("artifact_created");
    expect(timeline[0]!.artifactId).toBe("a1");
  });

  it("converts mode.changed event with phase info", () => {
    const events = [makeEvent("run1", "mode.changed", { from: "kun", to: "peng" })];
    const timeline = builder.fromEvents(events);
    expect(timeline[0]!.type).toBe("phase_changed");
    expect(timeline[0]!.fromPhase).toBe("kun");
    expect(timeline[0]!.toPhase).toBe("peng");
  });

  it("skips unknown event types", () => {
    const events = [makeEvent("run1", "lead.promoted")];
    const timeline = builder.fromEvents(events);
    expect(timeline).toHaveLength(0);
  });

  it("appends gate events", () => {
    const timeline = builder.fromEvents([makeEvent("run1", "run.started")]);
    const gates: Gate[] = [{
      id: "gate1",
      runId: "run1",
      artifactId: "a1",
      type: "approval",
      status: "approved",
      createdAt: new Date().toISOString(),
      decidedAt: new Date().toISOString(),
      decidedBy: "reviewer1",
      reason: "looks good",
    }];
    const result = builder.appendGateEvents(timeline, gates);
    expect(result.length).toBe(3); // run_started + gate_created + gate_decided
    const gateDecided = result.find(e => e.type === "gate_decided");
    expect(gateDecided?.summary).toContain("looks good");
  });

  it("sorts events by timestamp", () => {
    const now = Date.now();
    const events: SystemEvent[] = [
      { ...makeEvent("run1", "artifact.created"), createdAt: new Date(now + 1000).toISOString() },
      { ...makeEvent("run1", "run.started"), createdAt: new Date(now).toISOString() },
    ];
    const timeline = builder.fromEvents(events);
    expect(timeline[0]!.type).toBe("run_started");
    expect(timeline[1]!.type).toBe("artifact_created");
  });
});
