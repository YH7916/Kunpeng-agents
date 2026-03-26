import { describe, expect, it } from "vitest";

import {
  DEFAULT_PUBLISH_TARGET_KEY,
  ensurePublishTargetStartable,
  getPublishTargetDefinition,
  listPublishTargets,
  publishTargetKeySchema,
  resolvePublishTarget,
  resolvePublishTargetDestination,
  resolvePublishTargetPrefillUrl,
} from "./publish-targets.js";

describe("publish targets", () => {
  it("resolves the default publish target", () => {
    const target = getPublishTargetDefinition(DEFAULT_PUBLISH_TARGET_KEY);

    expect(target.destinationPath).toBe("/publish-demo");
    expect(target.supportsRunId).toBe(true);
    expect(target.titleSelector).toContain("title");
  });

  it("rejects unknown publish target keys", () => {
    expect(() => getPublishTargetDefinition("unknown-target")).toThrow();
    expect(() => publishTargetKeySchema.parse("unknown-target")).toThrow();
  });

  it("lists known targets", () => {
    expect(listPublishTargets().some((target) => target.key === DEFAULT_PUBLISH_TARGET_KEY)).toBe(true);
    expect(listPublishTargets().some((target) => target.key === "local-studio")).toBe(true);
    expect(listPublishTargets().some((target) => target.key === "github-issue-draft")).toBe(true);
  });

  it("resolves local destinations against a base URL", () => {
    const target = getPublishTargetDefinition("local-studio");

    expect(resolvePublishTargetDestination(target, "http://localhost:3100")).toBe(
      "http://localhost:3100/publish-studio",
    );
  });

  it("applies overrides without violating target capabilities", () => {
    const target = resolvePublishTarget("local-studio", {
      destinationPath: "/custom-studio",
      runIdSelector: 'input[name="runId"]',
      targetLabel: "Custom Studio",
    });

    expect(target.destinationPath).toBe("/custom-studio");
    expect(target.label).toBe("Custom Studio");
    expect(target.runIdSelector).toBeUndefined();
  });

  it("resolves absolute destinations directly", () => {
    const target = getPublishTargetDefinition("github-issue-draft");

    expect(target.destinationKind).toBe("absolute");
    expect(target.prefillStrategy).toBe("query-params");
    expect(target.queryDefaults).toEqual({
      labels: "enhancement,triage",
      template: "feature_request.yml",
    });
    expect(resolvePublishTargetDestination(target, "http://localhost:3100")).toBe(
      "https://github.com/octocat/Hello-World/issues/new",
    );
  });

  it("can build a query-prefilled absolute destination for future external targets", () => {
    const target = getPublishTargetDefinition("github-issue-draft");

    expect(
      resolvePublishTargetPrefillUrl(target, "http://localhost:3100", {
        title: "Kunpeng launch",
        body: "Artifact-first publish draft",
        runId: "run_demo1234",
      }),
    ).toBe(
      "https://github.com/octocat/Hello-World/issues/new?labels=enhancement%2Ctriage&template=feature_request.yml&title=Kunpeng+launch&body=Artifact-first+publish+draft",
    );
  });

  it("prevents prototype targets from being used as active run targets", () => {
    expect(() => ensurePublishTargetStartable("github-issue-draft")).toThrow(/prototype target/i);
    expect(ensurePublishTargetStartable("local-demo").key).toBe("local-demo");
  });
});
