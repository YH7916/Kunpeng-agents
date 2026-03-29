import { describe, it, expect } from "vitest";
import { ContextManager } from "./context-manager.js";
import type { Artifact } from "@kunpeng/shared";

function makeArtifact(id: string, type: string): Artifact {
  return {
    id,
    runId: "run1",
    type: type as Artifact["type"],
    status: "approved",
    title: `Artifact ${id}`,
    payload: {},
    producer: "user",
    parents: [],
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

describe("ContextManager", () => {
  it("returns all artifacts when under limit", () => {
    const mgr = new ContextManager(20);
    const artifacts = Array.from({ length: 10 }, (_, i) => makeArtifact(`a${i}`, "brief"));
    const window = mgr.buildWindow(artifacts);
    expect(window.compressed).toBe(false);
    expect(window.artifacts).toHaveLength(10);
    expect(window.summaries).toHaveLength(0);
    expect(window.totalCount).toBe(10);
  });

  it("compresses when over limit", () => {
    const mgr = new ContextManager(5);
    const artifacts = Array.from({ length: 10 }, (_, i) => makeArtifact(`a${i}`, "brief"));
    const window = mgr.buildWindow(artifacts);
    expect(window.compressed).toBe(true);
    expect(window.artifacts).toHaveLength(5);
    expect(window.summaries).toHaveLength(1);
    expect(window.totalCount).toBe(10);
  });

  it("keeps most recent artifacts in working memory", () => {
    const mgr = new ContextManager(3);
    const artifacts = Array.from({ length: 6 }, (_, i) => makeArtifact(`a${i}`, "brief"));
    const window = mgr.buildWindow(artifacts);
    expect(window.artifacts.map(a => a.id)).toEqual(["a3", "a4", "a5"]);
  });

  it("summarize produces readable string", () => {
    const mgr = new ContextManager(20);
    const artifacts = [
      makeArtifact("a1", "brief"),
      makeArtifact("a2", "brief"),
      makeArtifact("a3", "spec"),
    ];
    const summary = mgr.summarize(artifacts);
    expect(summary).toContain("2x brief");
    expect(summary).toContain("1x spec");
    expect(summary).toContain("compressed");
  });

  it("needsCompression returns false when under limit", () => {
    const mgr = new ContextManager(10);
    const artifacts = Array.from({ length: 5 }, (_, i) => makeArtifact(`a${i}`, "brief"));
    expect(mgr.needsCompression(artifacts)).toBe(false);
  });

  it("needsCompression returns true when over limit", () => {
    const mgr = new ContextManager(3);
    const artifacts = Array.from({ length: 5 }, (_, i) => makeArtifact(`a${i}`, "brief"));
    expect(mgr.needsCompression(artifacts)).toBe(true);
  });
});
