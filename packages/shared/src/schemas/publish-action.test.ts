import { describe, expect, it } from "vitest";

import { createPublishActionPayload, resolvePublishActionPayload } from "./publish-action.js";

describe("publish action payload", () => {
  it("creates a strict payload from a target key", () => {
    const payload = createPublishActionPayload({
      targetKey: "local-demo",
      copyPreview: "draft",
    });

    expect(payload.targetKey).toBe("local-demo");
    expect(payload.prefillStrategy).toBe("dom-selectors");
    expect(payload.titleSelector).toBe('input[name="title"]');
    expect(payload.runIdSelector).toBe('input[name="runId"]');
    expect(payload.steps).toHaveLength(3);
  });

  it("resolves older sparse payloads against target defaults", () => {
    const payload = resolvePublishActionPayload({
      targetKey: "local-studio",
      copyPreview: "fallback copy",
      payload: {
        destination: "Legacy destination",
      },
    });

    expect(payload.targetKey).toBe("local-studio");
    expect(payload.targetLabel).toBe("Local Publish Studio");
    expect(payload.prefillStrategy).toBe("dom-selectors");
    expect(payload.bodySelector).toBe('textarea[data-field="content"]');
    expect(payload.runIdSelector).toBeUndefined();
    expect(payload.copyPreview).toBe("fallback copy");
  });

  it("resolves query-param targets without requiring DOM selectors", () => {
    const payload = resolvePublishActionPayload({
      targetKey: "github-issue-draft",
      payload: {
        destination: "GitHub issue draft",
      },
    });

    expect(payload.targetKey).toBe("github-issue-draft");
    expect(payload.prefillStrategy).toBe("query-params");
    expect(payload.titleSelector).toBeUndefined();
    expect(payload.bodySelector).toBeUndefined();
    expect(payload.queryDefaults).toEqual({
      labels: "enhancement,triage",
      template: "feature_request.yml",
    });
    expect(payload.queryParams).toEqual({
      title: "title",
      body: "body",
    });
  });
});
