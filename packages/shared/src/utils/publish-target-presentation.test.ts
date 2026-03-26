import { describe, expect, it } from "vitest";

import { getPublishTargetDefinition } from "../constants/publish-targets.js";
import { describePublishTarget } from "./publish-target-presentation.js";

describe("describePublishTarget", () => {
  it("describes an active local target for UI consumers", () => {
    const presentation = describePublishTarget(getPublishTargetDefinition("local-demo"));

    expect(presentation.startable).toBe(true);
    expect(presentation.boundaryChipLabel).toBe("local sandbox");
    expect(presentation.boundaryLabel).toBe("local sandbox target");
    expect(presentation.prefillStrategyLabel).toBe("DOM selector prefill");
    expect(presentation.prefillBindingLabel).toContain('title:input[name="title"]');
    expect(presentation.titlePolicyLabel).toBe("hero-led title");
    expect(presentation.supportPolicyLabel).toBe("bullet support");
    expect(presentation.footerPolicyLabel).toBe("full footer");
    expect(presentation.queryDefaultsLabel).toBe("none");
    expect(presentation.runIdStatusLabel).toBe("supported");
    expect(presentation.selectorBindings[2]).toMatchObject({
      field: "runId",
      selector: 'input[name="runId"]',
      status: "required",
    });
  });

  it("describes a prototype absolute target without unsupported fields", () => {
    const presentation = describePublishTarget(getPublishTargetDefinition("github-issue-draft"));

    expect(presentation.startable).toBe(false);
    expect(presentation.boundaryChipLabel).toBe("absolute url");
    expect(presentation.prefillStrategyChipLabel).toBe("url query prefill");
    expect(presentation.prefillBindingLabel).toBe("title:title · body:body");
    expect(presentation.titleChipLabel).toBe("draft title");
    expect(presentation.supportPolicyLabel).toBe("no support lines");
    expect(presentation.footerPolicyLabel).toBe("no footer");
    expect(presentation.queryDefaultsLabel).toContain("labels=enhancement,triage");
    expect(presentation.queryDefaultBindings[1]).toMatchObject({
      key: "template",
      value: "feature_request.yml",
    });
    expect(presentation.runIdChipLabel).toBe("no run id field");
    expect(presentation.selectorBindings[0]).toMatchObject({
      field: "title",
      selector: undefined,
      status: "not_used",
    });
    expect(presentation.selectorBindings[2]).toMatchObject({
      field: "runId",
      selector: undefined,
      status: "not_used",
    });
    expect(presentation.prefillBindings[0]).toMatchObject({
      field: "title",
      mode: "query-param",
      value: "title",
    });
  });
});
