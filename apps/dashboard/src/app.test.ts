import { mkdtempSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";
import type { PublishDraftInput } from "@kunpeng/playwright-adapter";
import { afterEach, describe, expect, it } from "vitest";

import { createDashboardServer } from "./app.js";

const tempDirs: string[] = [];
const activeServers: Array<ReturnType<typeof createDashboardServer>> = [];

afterEach(async () => {
  await Promise.all(
    activeServers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        }),
    ),
  );

  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, {
      force: true,
      recursive: true,
    });
  }
});

function makeTempDataDir(): string {
  const dataDir = mkdtempSync(join(tmpdir(), "kunpeng-dashboard-"));
  tempDirs.push(dataDir);
  return dataDir;
}

async function startServer(dataDir: string): Promise<string> {
  const server = createDashboardServer({
    dataDir,
    port: 0,
    publishAdapter: {
      openDraft: async () => ({
        status: "opened",
      }),
    },
  });

  activeServers.push(server);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Expected server to bind to a TCP port.");
  }

  return `http://127.0.0.1:${String((address as AddressInfo).port)}`;
}

describe("createDashboardServer", () => {
  it("filters runs by approval status on the home page", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const pendingRun = plugin.routes.runs.start({
      idea: "需要等待人工审批的 run。",
    });
    const approvedRun = plugin.routes.runs.start({
      idea: "已经被人工批准的 run。",
    });

    plugin.routes.approvals.decide(approvedRun.runId, {
      verdict: "approved",
      reviewer: "tester",
      notes: "Looks solid.",
    });

    const baseUrl = await startServer(dataDir);
    const pageResponse = await fetch(`${baseUrl}/?approval=approved`);
    const html = await pageResponse.text();
    const apiResponse = await fetch(`${baseUrl}/api/runs?approval=approved`);
    const payload = (await apiResponse.json()) as {
      filter: {
        approval: string;
        mode: string;
        target: string;
      };
      runs: Array<{ runId: string }>;
      totalRuns: number;
    };

    expect(pageResponse.status).toBe(200);
    expect(html).toContain(approvedRun.runId);
    expect(html).toContain("Showing 1 of 2 runs.");
    expect(html).toContain("Mode Mix");
    expect(html).toContain("Lane Mix");
    expect(html).toContain("60-Second Walkthrough");
    expect(html).toContain("Operator Deck");
    expect(html).toContain("corepack pnpm dashboard:demo");
    expect(html).toContain("Mode Flow");
    expect(html).toContain("Lead History");
    expect(html).toContain("approval: approved");
    expect(html).toContain("approved lane");
    expect(html).toContain("editorial lane");
    expect(apiResponse.status).toBe(200);
    expect(payload.filter).toEqual({
      approval: "approved",
      mode: "all",
      target: "all",
    });
    expect(payload.totalRuns).toBe(2);
    expect(payload.runs).toHaveLength(1);
    expect(payload.runs[0]?.runId).toBe(approvedRun.runId);
    expect(payload.runs.some((run) => run.runId === pendingRun.runId)).toBe(false);
  });

  it("filters runs by target on the home page and API", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const demoRun = plugin.routes.runs.start({
      idea: "demo target run",
      publishTargetKey: "local-demo",
    });
    const studioRun = plugin.routes.runs.start({
      idea: "studio target run",
      publishTargetKey: "local-studio",
    });

    const baseUrl = await startServer(dataDir);
    const pageResponse = await fetch(`${baseUrl}/?target=local-studio`);
    const html = await pageResponse.text();
    const apiResponse = await fetch(`${baseUrl}/api/runs?target=local-studio`);
    const payload = (await apiResponse.json()) as {
      filter: {
        approval: string;
        mode: string;
        target: string;
      };
      runs: Array<{ publishTargetKey: string; runId: string }>;
      totalRuns: number;
    };

    expect(pageResponse.status).toBe(200);
    expect(html).toContain("Matrix Controls");
    expect(html).toContain("Showing 1 of 2 runs.");
    expect(html).toContain(studioRun.runId);
    expect(html).toContain('option value="local-studio" selected');
    expect(html).toContain("Current slice by publish lane");
    expect(html).toContain("target: Local Publish Studio");
    expect(html).toContain("Pending Review");
    expect(html).toContain("Studio Lane");
    expect(html).toContain("studio lane");
    expect(html).toContain("Open one pending replay and one approved replay");
    expect(html).toContain("filtered view: 1 / 2 pending");
    expect(apiResponse.status).toBe(200);
    expect(payload.filter).toEqual({
      approval: "all",
      mode: "all",
      target: "local-studio",
    });
    expect(payload.totalRuns).toBe(2);
    expect(payload.runs).toHaveLength(1);
    expect(payload.runs[0]?.publishTargetKey).toBe("local-studio");
  });

  it("accepts publish target selection when creating a run", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/runs`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        idea: "带着 publish target 启动 run。",
        publishTargetKey: "local-demo",
      }),
    });
    const payload = (await response.json()) as {
      publishTargetKey: string;
      runId: string;
      status: string;
    };
    const replayResponse = await fetch(`${baseUrl}/api/replay/${encodeURIComponent(payload.runId)}`);
    const replay = (await replayResponse.json()) as {
      run: {
        publishTargetKey: string;
      };
    };

    expect(response.status).toBe(201);
    expect(payload.publishTargetKey).toBe("local-demo");
    expect(replay.run.publishTargetKey).toBe("local-demo");
  });

  it("exposes the publish target registry over JSON", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/publish-targets`);
    const payload = (await response.json()) as {
      defaultTargetKey: string;
      startableTargetKeys: string[];
      targets: Array<{
        availability: string;
        destinationKind: string;
        draftProfile: {
          footerStyle: string;
          supportStyle: string;
          titleSource: string;
        };
        key: string;
        prefillStrategy: string;
        queryDefaults?: Record<string, string>;
        queryParams?: {
          body: string;
          title: string;
        };
        presentation: {
          boundaryLabel: string;
          footerPolicyLabel: string;
          prefillBindingLabel: string;
          prefillStrategyLabel: string;
          queryDefaultsLabel: string;
          runIdStatusLabel: string;
          startable: boolean;
          supportPolicyLabel: string;
          titlePolicyLabel: string;
        };
      }>;
    };

    expect(response.status).toBe(200);
    expect(payload.defaultTargetKey).toBe("local-demo");
    expect(payload.startableTargetKeys).toEqual(["local-demo", "local-studio"]);
    expect(payload.targets).toHaveLength(3);
    expect(payload.targets.find((target) => target.key === "github-issue-draft")).toMatchObject({
      availability: "prototype",
      destinationKind: "absolute",
      draftProfile: {
        footerStyle: "none",
        supportStyle: "none",
        titleSource: "draft-first",
      },
      key: "github-issue-draft",
      prefillStrategy: "query-params",
      queryDefaults: {
        labels: "enhancement,triage",
        template: "feature_request.yml",
      },
      queryParams: {
        title: "title",
        body: "body",
      },
      presentation: {
        boundaryLabel: "absolute url target",
        footerPolicyLabel: "no footer",
        prefillBindingLabel: "title:title · body:body",
        prefillStrategyLabel: "URL query prefill",
        queryDefaultsLabel: "labels=enhancement,triage · template=feature_request.yml",
        runIdStatusLabel: "not used",
        startable: false,
        supportPolicyLabel: "no support lines",
        titlePolicyLabel: "draft-led title",
      },
    });
  });

  it("exposes a detailed JSON view for a single publish target", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/publish-targets/github-issue-draft`);
    const payload = (await response.json()) as {
      destinationUrl: string;
      key: string;
      presentation: {
        prefillStrategyLabel: string;
        queryDefaultsLabel: string;
        startable: boolean;
      };
      sampleDraft: {
        body: string;
        runId: string;
        title: string;
      };
      samplePrefillUrl: string;
    };

    expect(response.status).toBe(200);
    expect(payload.key).toBe("github-issue-draft");
    expect(payload.destinationUrl).toBe("https://github.com/octocat/Hello-World/issues/new");
    expect(payload.presentation.prefillStrategyLabel).toBe("URL query prefill");
    expect(payload.presentation.queryDefaultsLabel).toContain("labels=enhancement,triage");
    expect(payload.presentation.startable).toBe(false);
    expect(payload.sampleDraft.title).toBe("Kunpeng signal draft");
    expect(payload.sampleDraft.runId).toBe("run_demo_signal_001");
    expect(payload.sampleDraft.body).toContain("manual approval stays explicit");
    expect(payload.samplePrefillUrl).toContain("labels=enhancement%2Ctriage");
    expect(payload.samplePrefillUrl).toContain("template=feature_request.yml");
    expect(payload.samplePrefillUrl).toContain("title=Kunpeng+signal+draft");
  });

  it("opens a local studio draft with target-specific selectors", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });
    const openedDrafts: PublishDraftInput[] = [];

    const started = plugin.routes.runs.start({
      idea: "验证第二个本地 publish target。",
      publishTargetKey: "local-studio",
    });

    plugin.routes.approvals.decide(started.runId, {
      verdict: "approved",
      reviewer: "tester",
    });

    const server = createDashboardServer({
      dataDir,
      port: 0,
      publishAdapter: {
        openDraft: async (input) => {
          openedDrafts.push(input);
          return {
            status: "opened",
          };
        },
      },
    });

    activeServers.push(server);

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Expected server to bind to a TCP port.");
    }

    const baseUrl = `http://127.0.0.1:${String((address as AddressInfo).port)}`;
    const response = await fetch(`${baseUrl}/api/runs/${encodeURIComponent(started.runId)}/publish/open`, {
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(openedDrafts).toHaveLength(1);
    expect(openedDrafts[0]?.destinationUrl).toBe(`${baseUrl}/publish-studio`);
    expect(openedDrafts[0]?.targetLabel).toBe("Local Publish Studio");
    expect(openedDrafts[0]?.titleSelector).toBe('input[data-field="headline"]');
    expect(openedDrafts[0]?.bodySelector).toBe('textarea[data-field="content"]');
    expect(openedDrafts[0]?.runIdSelector).toBeUndefined();
  });

  it("returns 400 for unknown publish targets", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/runs`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        idea: "试图用未知 target 启动 run。",
        publishTargetKey: "unknown-target",
      }),
    });

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Invalid enum value");
  });

  it("returns 400 for prototype publish targets that are not startable yet", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/runs`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        idea: "尝试启动一个 prototype target。",
        publishTargetKey: "github-issue-draft",
      }),
    });

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("prototype target");
  });

  it("shows prototype targets as disabled options on the home page", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(baseUrl);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("GitHub Issue Draft [prototype]");
    expect(html).toContain('value="github-issue-draft" disabled');
    expect(html).toContain("Prototype Targets");
    expect(html).toContain("Publish Target Matrix");
    expect(html).toContain("Matrix Controls");
    expect(html).toContain("hero title");
    expect(html).toContain("absolute url");
    expect(html).toContain("url query prefill");
    expect(html).toContain("labels=enhancement,triage");
    expect(html).toContain("prefill bindings:");
    expect(html).toContain("Inspect Bindings");
    expect(html).toContain("/targets/github-issue-draft");
    expect(html).toContain("Selector State");
    expect(html).toContain("title selector");
    expect(html).toContain("template default");
  });

  it("renders a dedicated target detail page", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/targets/github-issue-draft`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Target Detail");
    expect(html).toContain("GitHub Issue Draft");
    expect(html).toContain("Binding Array");
    expect(html).toContain("Destination Preview");
    expect(html).toContain("Registry Lineup");
    expect(html).toContain("template=feature_request.yml");
    expect(html).toContain("run_demo_signal_001");
    expect(html).toContain("/api/publish-targets/github-issue-draft");
  });

  it("shows approval history on replay pages", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const started = plugin.routes.runs.start({
      idea: "回放页要展示审批历史。",
    });

    plugin.routes.approvals.decide(started.runId, {
      verdict: "approved",
      reviewer: "tester",
      notes: "Ready to publish.",
    });

    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/runs/${encodeURIComponent(started.runId)}`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Approval History");
    expect(html).toContain("Publish Profile");
    expect(html).toContain("Flight Track");
    expect(html).toContain("Timeline Pulse");
    expect(html).toContain("Resolved Publish Snapshot");
    expect(html).toContain("Resolved Draft Payload");
    expect(html).toContain("Artifact Lineage");
    expect(html).toContain("Run Root");
    expect(html).toContain("Relay Node");
    expect(html).toContain("Terminal");
    expect(html).toContain("roots from run");
    expect(html).toContain("/targets/local-demo");
    expect(html).toContain("local sandbox target");
    expect(html).toContain("/publish-demo");
    expect(html).toContain("full footer");
    expect(html).toContain("tester");
    expect(html).toContain("Ready to publish.");
    expect(html).toContain("approval gate");
  });

  it("renders the publish demo page as a richer editorial surface", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/publish-demo?runId=run_demo_surface&title=Signal+Title&body=Signal+Body`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Launch Draft Editor");
    expect(html).toContain("manual verification lane");
    expect(html).toContain('name="runId"');
    expect(html).toContain('name="title"');
    expect(html).toContain('name="body"');
    expect(html).toContain("Prefill only, no auto-submit");
  });

  it("renders the publish studio page as a structured workspace", async () => {
    const dataDir = makeTempDataDir();
    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/publish-studio?runId=run_studio_surface&title=Studio+Title&body=Studio+Body`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain("Structured Publishing Workspace");
    expect(html).toContain("alternate selector map");
    expect(html).toContain('data-field="headline"');
    expect(html).toContain('data-field="content"');
    expect(html).toContain("run id is intentionally absent");
  });

  it("returns 400 for invalid approval payloads", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const started = plugin.routes.runs.start({
      idea: "校验审批接口的错误处理。",
    });

    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/approvals/${encodeURIComponent(started.runId)}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        verdict: "maybe",
      }),
    });

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Approval payload must include verdict=approved|rejected.");
  });

  it("returns 409 when trying to approve a run twice", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });

    const started = plugin.routes.runs.start({
      idea: "审批不应该允许重复提交。",
    });

    plugin.routes.approvals.decide(started.runId, {
      verdict: "approved",
      reviewer: "tester",
    });

    const baseUrl = await startServer(dataDir);
    const response = await fetch(`${baseUrl}/api/approvals/${encodeURIComponent(started.runId)}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        verdict: "rejected",
        reviewer: "tester",
      }),
    });

    expect(response.status).toBe(409);
    expect(await response.text()).toContain("not awaiting manual approval");
  });

  it("opens a publish demo draft after approval", async () => {
    const dataDir = makeTempDataDir();
    const plugin = registerKunpengPlugin({
      dataDir,
    });
    const openedDrafts: PublishDraftInput[] = [];

    const started = plugin.routes.runs.start({
      idea: "把 publish_action 真正接到浏览器预填。",
    });

    plugin.routes.approvals.decide(started.runId, {
      verdict: "approved",
      reviewer: "tester",
    });

    const server = createDashboardServer({
      dataDir,
      port: 0,
      publishAdapter: {
        openDraft: async (input) => {
          openedDrafts.push(input);
          return {
            status: "opened",
          };
        },
      },
    });

    activeServers.push(server);

    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Expected server to bind to a TCP port.");
    }

    const baseUrl = `http://127.0.0.1:${String((address as AddressInfo).port)}`;
    const response = await fetch(`${baseUrl}/api/runs/${encodeURIComponent(started.runId)}/publish/open`, {
      method: "POST",
    });
    const payload = (await response.json()) as { status: string };

    expect(response.status).toBe(200);
    expect(payload.status).toBe("opened");
    expect(openedDrafts).toHaveLength(1);
    expect(openedDrafts[0]?.destinationUrl).toBe(`${baseUrl}/publish-demo`);
    expect(openedDrafts[0]?.runId).toBe(started.runId);
    expect(openedDrafts[0]?.targetLabel).toBe("Local Publish Demo");
    expect(openedDrafts[0]?.titleSelector).toBe('input[name="title"]');
    expect(openedDrafts[0]?.bodySelector).toBe('textarea[name="body"]');
    expect(openedDrafts[0]?.body).toContain(`Run: ${started.runId}`);
  });
});
