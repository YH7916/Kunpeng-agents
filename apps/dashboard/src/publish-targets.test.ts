import { describe, expect, it } from "vitest";

import { getPublishTargetDefinition, listPublishTargets } from "./publish-targets.js";

describe("publish targets", () => {
  it("resolves the local demo target", () => {
    const target = getPublishTargetDefinition("local-demo");

    expect(target.destinationPath).toBe("/publish-demo");
    expect(target.prefillStrategy).toBe("dom-selectors");
    expect(target.titleSelector).toContain("title");
  });

  it("resolves the local studio target", () => {
    const target = getPublishTargetDefinition("local-studio");

    expect(target.destinationPath).toBe("/publish-studio");
    expect(target.supportsRunId).toBe(false);
    expect(target.prefillStrategy).toBe("dom-selectors");
    expect(target.titleSelector).toContain("headline");
  });

  it("lists known targets", () => {
    expect(listPublishTargets().some((target) => target.key === "local-demo")).toBe(true);
    expect(listPublishTargets().some((target) => target.key === "local-studio")).toBe(true);
    expect(listPublishTargets().some((target) => target.key === "github-issue-draft")).toBe(true);
  });
});
