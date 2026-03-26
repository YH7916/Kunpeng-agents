import { describe, expect, it } from "vitest";

import type { ReplayPayload } from "@kunpeng/core";

import { buildArtifactsExportPayload, buildTimelineMarkdownLines } from "./export-presenter.js";

const replay = {
  run: {
    id: "run_export1234",
    status: "completed",
    mode: "roost",
    idea: "demo",
    publishTargetKey: "local-demo",
    summary: "export summary",
    touchedAgents: ["composer", "envoy"],
    createdAt: "2026-03-25T00:00:00.000Z",
    updatedAt: "2026-03-25T00:00:00.000Z",
  },
  artifacts: [
    {
      id: "artifact_launch",
      runId: "run_export1234",
      type: "launch_pack",
      status: "approved",
      title: "Launch Pack",
      payload: {
        heroLine: "Kunpeng compresses work into artifacts.",
        supportLines: ["Kun -> Peng -> Roost"],
        publishDraft: "Draft copy",
        checklist: ["thesis", "mode", "boundary"],
        polished: true,
      },
      producer: "composer",
      parents: [],
      version: 1,
      createdAt: "2026-03-25T00:00:01.000Z",
      updatedAt: "2026-03-25T00:00:01.000Z",
    },
    {
      id: "artifact_publish",
      runId: "run_export1234",
      type: "publish_action",
      status: "approved",
      title: "Publish Action",
      payload: {
        targetKey: "local-demo",
      },
      producer: "envoy",
      parents: ["artifact_launch"],
      version: 1,
      createdAt: "2026-03-25T00:00:02.000Z",
      updatedAt: "2026-03-25T00:00:02.000Z",
    },
    {
      id: "artifact_decision",
      runId: "run_export1234",
      type: "decision",
      status: "approved",
      title: "Manual Approval",
      payload: {
        verdict: "approved",
        reviewer: "tester",
        notes: "Ready to ship.",
        targetArtifactId: "artifact_publish",
      },
      producer: "user",
      parents: ["artifact_publish"],
      version: 1,
      createdAt: "2026-03-25T00:00:03.000Z",
      updatedAt: "2026-03-25T00:00:03.000Z",
    },
  ],
  edges: [],
  events: [],
  timeline: [
    {
      at: "2026-03-25T00:00:04.000Z",
      actor: "envoy",
      summary: "Opened publish flow.",
    },
  ],
  modeJourney: ["kun", "peng", "roost"],
  leadHistory: [],
} satisfies ReplayPayload;

describe("export presenter", () => {
  it("builds a richer artifact export payload without losing raw artifacts", () => {
    const payload = buildArtifactsExportPayload(replay);

    expect(payload.run.publishTargetLabel).toBe("Local Publish Demo");
    expect(payload.run.modeJourneyLabel).toBe("kun -> peng -> roost");
    expect(payload.run.publishSnapshot?.destinationUrl).toBe("http://localhost:3000/publish-demo");
    expect(payload.run.publishSnapshot?.title).toBe("Kunpeng compresses work into artifacts.");
    expect(payload.artifacts).toHaveLength(3);
    expect(payload.artifactView[1]?.parentsLabel).toBe("artifact_launch");
    expect(payload.approvals[0]?.reviewer).toBe("tester");
  });

  it("builds markdown lines with approval history and timeline context", () => {
    const lines = buildTimelineMarkdownLines(replay);
    const markdown = lines.join("\n");

    expect(markdown).toContain("## Approval History");
    expect(markdown).toContain("Local Publish Demo");
    expect(markdown).toContain("Ready to ship.");
    expect(markdown).toContain("Resolved destination: http://localhost:3000/publish-demo");
    expect(markdown).toContain("Opened publish flow.");
  });
});
