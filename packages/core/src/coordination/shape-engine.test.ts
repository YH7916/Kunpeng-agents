import { describe, expect, it } from "vitest";

import type { Artifact, ArtifactEdge } from "@kunpeng/shared";

import { ShapeEngine } from "./shape-engine.js";
import type { ModeSignals } from "./mode-machine.js";

function makeSignals(patch: Partial<ModeSignals> = {}): ModeSignals {
  return {
    dependencyDensity: 0.2,
    crossAgentHandoffs: 0,
    reworkOpen: 0,
    externalActionPending: false,
    publishApproved: false,
    summaryWritten: false,
    ...patch,
  };
}

function makeArtifact(type: Artifact["type"], status: Artifact["status"], producer: Artifact["producer"]): Artifact {
  return {
    id: `${type}-${producer}`,
    type,
    status,
    producer,
    runId: "run-shape",
    title: type,
    payload: {},
    parents: [],
    version: 1,
    createdAt: "2026-03-30T00:00:00.000Z",
    updatedAt: "2026-03-30T00:00:00.000Z",
  };
}

describe("ShapeEngine", () => {
  const engine = new ShapeEngine();
  const edges: ArtifactEdge[] = [];

  it("keeps Kun in exploration with scout focus", () => {
    const directive = engine.evaluate({
      mode: "kun",
      artifacts: [],
      edges,
      signals: makeSignals(),
    });

    expect(directive.priority).toBe("explore");
    expect(directive.preferredActor).toBe("scout");
    expect(directive.hints[0]?.agentId).toBe("scout");
  });

  it("pushes rejected specs in Peng toward composer-led convergence", () => {
    const directive = engine.evaluate({
      mode: "peng",
      artifacts: [makeArtifact("spec", "rejected", "composer")],
      edges,
      signals: makeSignals({ reworkOpen: 1 }),
    });

    expect(directive.priority).toBe("converge");
    expect(directive.preferredActor).toBe("composer");
    expect(directive.focus?.target).toBe("composer");
    expect(directive.hints[0]?.action).toBe("revise-spec");
  });

  it("pushes external actions in Peng toward envoy", () => {
    const directive = engine.evaluate({
      mode: "peng",
      artifacts: [makeArtifact("launch_pack", "approved", "composer")],
      edges,
      signals: makeSignals({ externalActionPending: true }),
    });

    expect(directive.preferredActor).toBe("envoy");
    expect(directive.hints[0]?.action).toBe("prepare-publish");
  });

  it("moves Roost into archive bias with archivist focus", () => {
    const directive = engine.evaluate({
      mode: "roost",
      artifacts: [makeArtifact("publish_action", "approved", "envoy")],
      edges,
      signals: makeSignals({ publishApproved: true }),
    });

    expect(directive.priority).toBe("archive");
    expect(directive.preferredActor).toBe("archivist");
    expect(directive.hints[0]?.action).toBe("write-summary");
  });
});
