import { describe, expect, it } from "vitest";

import type { ReplayPayload } from "@kunpeng/core";

import { buildPublishDraftInput } from "./publish.js";

const replay = {
  run: {
    id: "run_demo1234",
    status: "completed",
    mode: "roost",
    idea: "demo",
    publishTargetKey: "local-demo",
    summary: "demo",
    touchedAgents: ["scout", "composer"],
    createdAt: "2026-03-25T00:00:00.000Z",
    updatedAt: "2026-03-25T00:00:00.000Z",
  },
  artifacts: [
    {
      id: "artifact_launch",
      runId: "run_demo1234",
      type: "launch_pack",
      status: "approved",
      title: "Launch Pack",
      payload: {
        heroLine: "Kunpeng lets artifact flow take the lead.",
        publishDraft: "Artifact-first collaboration, emergent lead, replay-native control plane.",
        supportLines: ["Kun -> Peng -> Roost", "Lead Wing emerges under pressure"],
        checklist: ["thesis", "mode", "boundary"],
        polished: false,
      },
      producer: "composer",
      parents: [],
      version: 1,
      createdAt: "2026-03-25T00:00:00.000Z",
      updatedAt: "2026-03-25T00:00:00.000Z",
    },
    {
      id: "artifact_publish",
      runId: "run_demo1234",
      type: "publish_action",
      status: "approved",
      title: "Publish Action",
      payload: {},
      producer: "envoy",
      parents: ["artifact_launch"],
      version: 1,
      createdAt: "2026-03-25T00:00:00.000Z",
      updatedAt: "2026-03-25T00:00:00.000Z",
    },
  ],
  edges: [],
  events: [],
  timeline: [],
  modeJourney: ["kun", "peng", "roost"],
  leadHistory: [],
} satisfies ReplayPayload;

describe("buildPublishDraftInput", () => {
  it("builds a prefill payload from launch artifacts", () => {
    const draft = buildPublishDraftInput(replay, "http://localhost:3100");

    expect(draft.destinationUrl).toBe("http://localhost:3100/publish-demo");
    expect(draft.prefillStrategy).toBe("dom-selectors");
    expect(draft.targetLabel).toBe("Local Publish Demo");
    expect(draft.titleSelector).toBe('input[name="title"]');
    expect(draft.bodySelector).toBe('textarea[name="body"]');
    expect(draft.runId).toBe("run_demo1234");
    expect(draft.title).toContain("Kunpeng");
    expect(draft.body).toContain("- Kun -> Peng -> Roost");
    expect(draft.body).toContain("Run: run_demo1234");
    expect(draft.body).toContain("Mode journey: kun -> peng -> roost");
  });

  it("supports an alternate local publish target with different selectors", () => {
    const studioReplay = {
      ...replay,
      run: {
        ...replay.run,
        publishTargetKey: "local-studio",
      },
      artifacts: replay.artifacts.map((artifact) =>
        artifact.type === "publish_action"
          ? {
              ...artifact,
              payload: {
                targetKey: "local-studio",
              },
            }
          : artifact,
      ),
    } satisfies ReplayPayload;

    const draft = buildPublishDraftInput(studioReplay, "http://localhost:3100");

    expect(draft.destinationUrl).toBe("http://localhost:3100/publish-studio");
    expect(draft.prefillStrategy).toBe("dom-selectors");
    expect(draft.targetLabel).toBe("Local Publish Studio");
    expect(draft.titleSelector).toBe('input[data-field="headline"]');
    expect(draft.bodySelector).toBe('textarea[data-field="content"]');
    expect(draft.runIdSelector).toBeUndefined();
    expect(draft.body).toContain("Journey: kun -> peng -> roost");
    expect(draft.body).not.toContain("Run: run_demo1234");
    expect(draft.body).toContain("Kun -> Peng -> Roost");
    expect(draft.body).not.toContain("- Kun -> Peng -> Roost");
  });
});
