import { describe, expect, it } from "vitest";

import { getPublishTargetDefinition } from "../constants/publish-targets.js";
import { resolveLaunchPackPayload } from "../schemas/launch-pack.js";
import { composePublishDraftCopy } from "./publish-draft.js";

const launchPack = resolveLaunchPackPayload({
  heroLine: "Kunpeng lets artifacts lead.",
  supportLines: ["Kun -> Peng -> Roost", "Lead Wing emerges under pressure"],
  publishDraft: "Artifact-first collaboration with replay-native control.",
  checklist: ["thesis", "mode", "boundary"],
  polished: true,
});

describe("composePublishDraftCopy", () => {
  it("builds a full demo-style draft for local-demo", () => {
    const copy = composePublishDraftCopy({
      target: getPublishTargetDefinition("local-demo"),
      launchPack,
      runId: "run_demo1234",
      modeJourney: ["kun", "peng", "roost"],
    });

    expect(copy.title).toBe("Kunpeng lets artifacts lead.");
    expect(copy.body).toContain("- Kun -> Peng -> Roost");
    expect(copy.body).toContain("Run: run_demo1234");
    expect(copy.body).toContain("Mode journey: kun -> peng -> roost");
  });

  it("builds a more compact studio-style draft", () => {
    const copy = composePublishDraftCopy({
      target: getPublishTargetDefinition("local-studio"),
      launchPack,
      runId: "run_demo1234",
      modeJourney: ["kun", "peng", "roost"],
    });

    expect(copy.body).toContain("Kun -> Peng -> Roost");
    expect(copy.body).not.toContain("- Kun -> Peng -> Roost");
    expect(copy.body).toContain("Journey: kun -> peng -> roost");
    expect(copy.body).not.toContain("Run: run_demo1234");
  });

  it("supports conservative github issue draft copy defaults", () => {
    const copy = composePublishDraftCopy({
      target: getPublishTargetDefinition("github-issue-draft"),
      launchPack,
      runId: "run_demo1234",
      modeJourney: ["kun", "peng", "roost"],
    });

    expect(copy.title).toBe("Artifact-first collaboration with replay-native control.");
    expect(copy.body).toBe("Artifact-first collaboration with replay-native control.");
  });
});
