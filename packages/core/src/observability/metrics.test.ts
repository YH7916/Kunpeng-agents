import { describe, it, expect, beforeEach } from "vitest";
import { MetricsCollector } from "./metrics.js";
import type { Run, SystemEvent } from "@kunpeng/shared";
import type { Gate } from "../coordination/gate-manager.js";

function makeRun(id: string, mode = "kun"): Run {
  return {
    id,
    status: "active",
    mode: mode as Run["mode"],
    idea: "test idea",
    publishTargetKey: "local-demo",
    summary: "",
    touchedAgents: [],
    createdAt: new Date(Date.now() - 5000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function makeEvent(runId: string, type: SystemEvent["type"]): SystemEvent {
  return {
    id: `evt_${Math.random().toString(36).slice(2)}`,
    runId,
    type,
    actor: "user",
    payload: {},
    createdAt: new Date().toISOString(),
  };
}

function makeGate(runId: string, status: Gate["status"]): Gate {
  return {
    id: `gate_${Math.random().toString(36).slice(2)}`,
    runId,
    artifactId: "a1",
    type: "approval",
    status,
    createdAt: new Date().toISOString(),
  };
}

describe("MetricsCollector", () => {
  let collector: MetricsCollector;

  beforeEach(() => {
    collector = new MetricsCollector();
  });

  it("records successful task", () => {
    collector.recordTask("claw1", 100, true);
    const m = collector.getClawMetrics("claw1")!;
    expect(m.tasksCompleted).toBe(1);
    expect(m.tasksFailed).toBe(0);
    expect(m.totalDurationMs).toBe(100);
    expect(m.avgDurationMs).toBe(100);
  });

  it("records failed task", () => {
    collector.recordTask("claw1", 200, false);
    const m = collector.getClawMetrics("claw1")!;
    expect(m.tasksCompleted).toBe(0);
    expect(m.tasksFailed).toBe(1);
  });

  it("accumulates multiple tasks", () => {
    collector.recordTask("claw1", 100, true);
    collector.recordTask("claw1", 300, true);
    const m = collector.getClawMetrics("claw1")!;
    expect(m.tasksCompleted).toBe(2);
    expect(m.totalDurationMs).toBe(400);
    expect(m.avgDurationMs).toBe(200);
  });

  it("returns undefined for unknown claw", () => {
    expect(collector.getClawMetrics("unknown")).toBeUndefined();
  });

  it("returns all claw metrics", () => {
    collector.recordTask("claw1", 100, true);
    collector.recordTask("claw2", 200, false);
    expect(collector.getAllClawMetrics()).toHaveLength(2);
  });

  it("builds run metrics correctly", () => {
    const run = makeRun("run1", "peng");
    const events = [
      makeEvent("run1", "artifact.created"),
      makeEvent("run1", "artifact.created"),
      makeEvent("run1", "mode.changed"),
    ];
    const gates = [
      makeGate("run1", "pending"),
      makeGate("run1", "approved"),
    ];
    const metrics = collector.buildRunMetrics(run, events, gates);
    expect(metrics.runId).toBe("run1");
    expect(metrics.artifactCount).toBe(2);
    expect(metrics.eventCount).toBe(3);
    expect(metrics.gateCount).toBe(2);
    expect(metrics.pendingGateCount).toBe(1);
    expect(metrics.currentMode).toBe("peng");
    expect(metrics.durationMs).toBeGreaterThan(0);
  });
});
