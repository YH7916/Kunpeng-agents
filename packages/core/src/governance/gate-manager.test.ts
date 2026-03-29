import { describe, it, expect, beforeEach } from "vitest";
import { GateManager } from "./gate-manager.js";

describe("GateManager", () => {
  let manager: GateManager;

  beforeEach(() => {
    manager = new GateManager();
  });

  it("creates a gate with pending status", () => {
    const gate = manager.createGate("run1", "artifact1", "approval");
    expect(gate.status).toBe("pending");
    expect(gate.runId).toBe("run1");
    expect(gate.artifactId).toBe("artifact1");
    expect(gate.type).toBe("approval");
    expect(gate.id).toMatch(/^gate_/);
  });

  it("approves a pending gate", () => {
    const gate = manager.createGate("run1", "artifact1", "approval");
    const approved = manager.approve(gate.id, "reviewer1", "looks good");
    expect(approved.status).toBe("approved");
    expect(approved.decidedBy).toBe("reviewer1");
    expect(approved.reason).toBe("looks good");
    expect(approved.decidedAt).toBeDefined();
  });

  it("rejects a pending gate", () => {
    const gate = manager.createGate("run1", "artifact1", "approval");
    const rejected = manager.reject(gate.id, "reviewer1", "not ready");
    expect(rejected.status).toBe("rejected");
    expect(rejected.reason).toBe("not ready");
  });

  it("skips a pending gate", () => {
    const gate = manager.createGate("run1", "artifact1", "validation");
    const skipped = manager.skip(gate.id, "auto-skip");
    expect(skipped.status).toBe("skipped");
  });

  it("throws when approving non-pending gate", () => {
    const gate = manager.createGate("run1", "artifact1", "approval");
    manager.approve(gate.id, "reviewer1");
    expect(() => manager.approve(gate.id, "reviewer2")).toThrow();
  });

  it("lists only pending gates for a run", () => {
    const g1 = manager.createGate("run1", "a1", "approval");
    const g2 = manager.createGate("run1", "a2", "validation");
    manager.createGate("run2", "a3", "approval");
    manager.approve(g1.id, "reviewer1");

    const pending = manager.listPendingGates("run1");
    expect(pending).toHaveLength(1);
    expect(pending[0]!.id).toBe(g2.id);
  });

  it("lists all gates for a run", () => {
    manager.createGate("run1", "a1", "approval");
    manager.createGate("run1", "a2", "validation");
    manager.createGate("run2", "a3", "approval");

    expect(manager.listGates("run1")).toHaveLength(2);
    expect(manager.listGates("run2")).toHaveLength(1);
  });

  it("returns correct gate type for known artifact types", () => {
    expect(manager.requiresGate("publish_action")).toBe("approval");
    expect(manager.requiresGate("launch_pack")).toBe("validation");
    expect(manager.requiresGate("brief")).toBeNull();
    expect(manager.requiresGate("unknown")).toBeNull();
  });

  it("retrieves gate by id", () => {
    const gate = manager.createGate("run1", "a1", "security");
    expect(manager.getGate(gate.id)).toEqual(gate);
    expect(manager.getGate("nonexistent")).toBeUndefined();
  });
});
