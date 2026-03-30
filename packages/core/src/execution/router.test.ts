import { describe, expect, it } from "vitest";

import type { Artifact, Run, SystemEvent } from "@kunpeng/shared";

import type { ShapeDirective } from "../coordination/shape-engine.js";
import { RoutingEngine } from "./router.js";

function makeRun(mode: Run["mode"]): Run {
  return {
    id: "run-1",
    status: "active",
    mode,
    idea: "Shape-aware routing",
    publishTargetKey: "local-demo",
    summary: "test",
    touchedAgents: [],
    createdAt: "2026-03-30T00:00:00.000Z",
    updatedAt: "2026-03-30T00:00:00.000Z",
  };
}

function makeArtifact(
  type: Artifact["type"],
  status: Artifact["status"],
  producer?: Artifact["producer"],
): Artifact {
  return {
    id: `${type}-1`,
    type,
    status,
    producer: producer ?? (type === "spec" ? "composer" : "user"),
    runId: "run-1",
    title: type,
    payload: {},
    parents: [],
    version: 1,
    createdAt: "2026-03-30T00:00:00.000Z",
    updatedAt: "2026-03-30T00:00:00.000Z",
  };
}

describe("RoutingEngine", () => {
  const engine = new RoutingEngine();
  const events: SystemEvent[] = [];
  const pengDirective: ShapeDirective = {
    mode: "peng",
    priority: "converge",
    preferredActor: "composer",
    contextPolicy: "compressed",
    focus: {
      kind: "actor",
      target: "composer",
      reason: "关键路径收束到返工修复。",
    },
    hints: [
      { agentId: "composer", action: "revise-spec", priority: 4.6 },
    ],
  };

  it("keeps rejected specs in Kun on evidence-gathering path", () => {
    const action = engine.planNextAction({
      run: makeRun("kun"),
      artifacts: [makeArtifact("brief", "approved"), makeArtifact("spec", "rejected")],
      events,
      scoutNotes: ["need more context"],
    });

    expect(action?.actor).toBe("scout");
    expect(action?.kind).toBe("gather-context");
  });

  it("switches rejected specs in Peng to direct revision without needing a lead wing", () => {
    const action = engine.planNextAction({
      run: makeRun("peng"),
      artifacts: [makeArtifact("brief", "approved"), makeArtifact("spec", "rejected")],
      events,
      scoutNotes: ["need more context"],
      shapeDirective: pengDirective,
    });

    expect(action?.actor).toBe("composer");
    expect(action?.kind).toBe("revise-spec");
  });

  it("lets shape directives override mode-level fallback when the system decides to converge", () => {
    const action = engine.planNextAction({
      run: makeRun("kun"),
      artifacts: [
        makeArtifact("brief", "approved", "composer"),
        makeArtifact("spec", "approved", "composer"),
        makeArtifact("launch_pack", "approved", "composer"),
      ],
      events,
      scoutNotes: ["context ready"],
      shapeDirective: {
        mode: "peng",
        priority: "converge",
        preferredActor: "envoy",
        contextPolicy: "compressed",
        focus: {
          kind: "actor",
          target: "envoy",
          reason: "外部动作窗口已打开。",
        },
        hints: [{ agentId: "envoy", action: "prepare-publish", priority: 4.8 }],
      },
    });

    expect(action?.actor).toBe("envoy");
    expect(action?.kind).toBe("prepare-publish");
    expect(action?.shapedByForm).toBe(true);
  });
});
