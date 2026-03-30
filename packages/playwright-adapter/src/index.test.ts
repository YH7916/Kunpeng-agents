import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const goto = vi.fn();
  const fill = vi.fn();
  const count = vi.fn();
  const locator = vi.fn();
  const close = vi.fn();
  const page = {
    goto,
    locator,
  };
  const browser = {
    close,
    newPage: vi.fn(async () => page),
  };
  const launch = vi.fn(async () => browser);

  return {
    browser,
    close,
    count,
    fill,
    goto,
    launch,
    locator,
    page,
  };
});

vi.mock("playwright", () => ({
  chromium: {
    launch: mocks.launch,
  },
}));

import { PlaywrightPublishAdapter } from "./index.js";

describe("PlaywrightPublishAdapter", () => {
  beforeEach(() => {
    mocks.goto.mockReset();
    mocks.fill.mockReset();
    mocks.count.mockReset();
    mocks.locator.mockReset();
    mocks.close.mockReset();
    mocks.launch.mockReset();
    mocks.browser.newPage.mockReset();

    mocks.count.mockResolvedValue(1);
    mocks.fill.mockResolvedValue(undefined);
    mocks.close.mockResolvedValue(undefined);
    mocks.browser.newPage.mockResolvedValue(mocks.page);
    mocks.launch.mockResolvedValue(mocks.browser);
    mocks.locator.mockImplementation(() => ({
      count: mocks.count,
      fill: mocks.fill,
    }));
  });

  it("builds a query-param destination url before navigation", async () => {
    const adapter = new PlaywrightPublishAdapter({
      headless: true,
      keepOpen: false,
    });

    const result = await adapter.openDraft({
      body: "Show replay artifacts in the publish flow",
      destinationUrl: "https://github.com/octocat/Hello-World/issues/new",
      prefillStrategy: "query-params",
      queryDefaults: {
        labels: "enhancement,triage",
        template: "feature_request.yml",
      },
      queryParams: {
        body: "body",
        runId: "run_id",
        title: "title",
      },
      runId: "run-123",
      targetLabel: "GitHub Issue Draft",
      title: "Add replay visibility",
    });

    expect(mocks.goto).toHaveBeenCalledTimes(1);
    const [navigatedUrl] = mocks.goto.mock.calls[0] ?? [];
    const parsedUrl = new URL(String(navigatedUrl));

    expect(parsedUrl.searchParams.get("labels")).toBe("enhancement,triage");
    expect(parsedUrl.searchParams.get("template")).toBe("feature_request.yml");
    expect(parsedUrl.searchParams.get("title")).toBe("Add replay visibility");
    expect(parsedUrl.searchParams.get("body")).toBe("Show replay artifacts in the publish flow");
    expect(parsedUrl.searchParams.get("run_id")).toBe("run-123");
    expect(mocks.locator).not.toHaveBeenCalled();
    expect(result.filledFields).toEqual(["title", "body", "runId"]);
  });

  it("fills required selectors for dom-selector targets", async () => {
    const adapter = new PlaywrightPublishAdapter({
      headless: true,
      keepOpen: false,
    });

    const result = await adapter.openDraft({
      body: "Body copy",
      bodySelector: 'textarea[name="body"]',
      destinationUrl: "http://localhost:3000/publish-demo",
      prefillStrategy: "dom-selectors",
      runId: "run-456",
      runIdSelector: 'input[name="runId"]',
      targetLabel: "Local Publish Demo",
      title: "Demo title",
      titleSelector: 'input[name="title"]',
    });

    expect(mocks.goto).toHaveBeenCalledWith("http://localhost:3000/publish-demo", {
      waitUntil: "domcontentloaded",
    });
    expect(mocks.locator).toHaveBeenCalledTimes(3);
    expect(mocks.fill).toHaveBeenCalledTimes(3);
    expect(result.filledFields).toEqual(["title", "body", "runId"]);
  });
});
