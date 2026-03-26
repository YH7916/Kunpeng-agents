import { describe, expect, it } from "vitest";

import type { ReplayPayload } from "@kunpeng/core";

import { buildReplayView } from "./replay-view.js";

const replay = {
  run: {
    id: "run_view1234",
    status: "completed",
    mode: "roost",
    idea: "demo",
    publishTargetKey: "local-studio",
    summary: "demo summary",
    touchedAgents: ["composer", "envoy"],
    createdAt: "2026-03-25T00:00:00.000Z",
    updatedAt: "2026-03-25T00:00:00.000Z",
  },
  artifacts: [
    {
      id: "artifact_launch",
      runId: "run_view1234",
      type: "launch_pack",
      status: "approved",
      title: "Launch Pack",
      payload: {
        heroLine: "Kunpeng lets coordination emerge.",
        supportLines: ["Artifacts flow"],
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
      runId: "run_view1234",
      type: "publish_action",
      status: "approved",
      title: "Publish Action",
      payload: {
        targetKey: "local-studio",
      },
      producer: "envoy",
      parents: ["artifact_launch"],
      version: 1,
      createdAt: "2026-03-25T00:00:02.000Z",
      updatedAt: "2026-03-25T00:00:02.000Z",
    },
    {
      id: "artifact_decision",
      runId: "run_view1234",
      type: "decision",
      status: "approved",
      title: "Manual Approval",
      payload: {
        verdict: "approved",
        reviewer: "tester",
        notes: "Ready to publish.",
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
  events: [{ id: "event_1", runId: "run_view1234", type: "approval.recorded", actor: "user", payload: {}, createdAt: "2026-03-25T00:00:03.000Z" }],
  timeline: [],
  modeJourney: ["kun", "peng", "roost"],
  leadHistory: [{ agentId: "composer", score: 0.92, reasons: ["rework"], promotedAt: "2026-03-25T00:00:02.000Z" }],
} satisfies ReplayPayload;

describe("buildReplayView", () => {
  it("collects replay display data in one place", () => {
    const view = buildReplayView(replay, "http://localhost:3000");

    expect(view.publishTargetLabel).toBe("Local Publish Studio");
    expect(view.modeJourneyLabel).toBe("kun -> peng -> roost");
    expect(view.leadSummary).toContain("composer");
    expect(view.artifactCount).toBe(3);
    expect(view.artifactEdgeCount).toBe(0);
    expect(view.eventCount).toBe(1);
    expect(view.approvalHistory[0]?.reviewer).toBe("tester");
    expect(view.approvalHistory[0]?.targetArtifactId).toBe("artifact_publish");
    expect(view.artifacts[1]?.parentsLabel).toBe("artifact_launch");
    expect(view.publishTargetKey).toBe("local-studio");
    expect(view.publishTargetAvailability).toBe("active");
    expect(view.publishTargetTypeLabel).toBe("local sandbox target");
    expect(view.publishTargetPrefillBindingLabel).toContain('title:input[data-field="headline"]');
    expect(view.publishTargetPrefillStrategyLabel).toBe("DOM selector prefill");
    expect(view.publishTargetQueryDefaultsLabel).toBe("none");
    expect(view.publishTargetDraftProfileLabel).toBe("hero-led title");
    expect(view.publishTargetSupportLabel).toBe("line support");
    expect(view.publishTargetFooterLabel).toBe("compact footer");
    expect(view.publishTargetSupportsRunId).toBe(false);
    expect(view.publishSnapshot?.destinationUrl).toBe("http://localhost:3000/publish-studio");
    expect(view.publishSnapshot?.title).toBe("Kunpeng lets coordination emerge.");
    expect(view.publishSnapshot?.body).toContain("Artifacts flow");
    expect(view.publishSnapshot?.runId).toBe("run_view1234");
    expect(view.publishSnapshot?.titleSelector).toBe('input[data-field="headline"]');
    expect(view.publishSnapshot?.bodySelector).toBe('textarea[data-field="content"]');
    expect(view.publishSnapshot?.targetDetailHref).toBe("/targets/local-studio");
    expect(view.artifactLineage[0]?.relationSummary).toBe("roots from run");
    expect(view.artifactLineage[0]?.childIds).toEqual(["artifact_publish"]);
    expect(view.artifactLineage[1]?.parentIds).toEqual(["artifact_launch"]);
    expect(view.artifactLineage[1]?.childIds).toEqual(["artifact_decision"]);
    expect(view.artifactLineage[2]?.relationSummary).toBe("lands as terminal artifact");
  });
});
