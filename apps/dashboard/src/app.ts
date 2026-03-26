import { createServer, type IncomingMessage, type Server as HttpServer } from "node:http";

import { registerKunpengPlugin } from "@kunpeng/openclaw-plugin";
import { PlaywrightPublishAdapter, type PublishDraftInput } from "@kunpeng/playwright-adapter";

import { buildArtifactsJson, buildReplayJson, buildTimelineMarkdown } from "./exports.js";
import {
  countRunsByApprovalStatus,
  filterRuns,
  parseRunApprovalFilter,
  parseRunModeFilter,
  parseRunTargetFilter,
} from "./filters.js";
import {
  DEFAULT_PUBLISH_TARGET_KEY,
  describePublishTarget,
  getPublishTargetDefinition,
  listPublishTargets,
  listStartablePublishTargets,
} from "./publish-targets.js";
import { buildPublishDraftInput } from "./publish.js";
import {
  renderPublishDemoPage,
  renderPublishStudioPage,
  renderPublishTargetDetailPage,
  renderReplayPage,
  renderRunsPage,
} from "./render.js";
import { buildRunMatrixItem } from "./run-matrix.js";
import { buildPublishTargetDetailView } from "./target-view.js";

class HttpError extends Error {
  public constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

export interface DashboardAppOptions {
  dataDir: string;
  port: number;
  plugin?: ReturnType<typeof registerKunpengPlugin>;
  publishAdapter?: {
    openDraft(input: PublishDraftInput): Promise<unknown>;
  };
}

async function readRequestBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf8");
}

function parseJsonBody<T>(rawBody: string, errorMessage: string): T {
  try {
    return JSON.parse(rawBody) as T;
  } catch {
    throw new HttpError(400, errorMessage);
  }
}

async function readStartRunInputFromRequest(request: IncomingMessage): Promise<{
  idea: string;
  publishTargetKey?: string | undefined;
}> {
  const rawBody = await readRequestBody(request);
  const contentType = request.headers["content-type"] ?? "";

  if (contentType.includes("application/json")) {
    const parsed = parseJsonBody<{ idea?: unknown; publishTargetKey?: unknown }>(
      rawBody,
      "Request body must be valid JSON.",
    );

    if (typeof parsed.idea !== "string" || parsed.idea.trim().length === 0) {
      throw new HttpError(400, "JSON body must include a string `idea` field.");
    }

    return {
      idea: parsed.idea,
      publishTargetKey: typeof parsed.publishTargetKey === "string" ? parsed.publishTargetKey : undefined,
    };
  }

  const params = new URLSearchParams(rawBody);
  const idea = params.get("idea");

  if (!idea) {
    throw new HttpError(400, "Form body must include `idea`.");
  }

  return {
    idea,
    publishTargetKey: params.get("publishTargetKey") ?? undefined,
  };
}

async function readApprovalInput(request: IncomingMessage): Promise<{
  verdict: "approved" | "rejected";
  reviewer?: string | undefined;
  notes?: string | undefined;
}> {
  const rawBody = await readRequestBody(request);
  const contentType = request.headers["content-type"] ?? "";

  if (contentType.includes("application/json")) {
    const parsed = parseJsonBody<{
      verdict?: unknown;
      reviewer?: unknown;
      notes?: unknown;
    }>(rawBody, "Approval payload must be valid JSON.");

    if (parsed.verdict !== "approved" && parsed.verdict !== "rejected") {
      throw new HttpError(400, "Approval payload must include verdict=approved|rejected.");
    }

    const result: {
      verdict: "approved" | "rejected";
      reviewer?: string | undefined;
      notes?: string | undefined;
    } = {
      verdict: parsed.verdict,
    };

    if (typeof parsed.reviewer === "string") {
      result.reviewer = parsed.reviewer;
    }

    if (typeof parsed.notes === "string") {
      result.notes = parsed.notes;
    }

    return result;
  }

  const params = new URLSearchParams(rawBody);
  const verdict = params.get("verdict");

  if (verdict !== "approved" && verdict !== "rejected") {
    throw new HttpError(400, "Approval form must include verdict=approved|rejected.");
  }

  const result: {
    verdict: "approved" | "rejected";
    reviewer?: string | undefined;
    notes?: string | undefined;
  } = {
    verdict,
  };

  const reviewer = params.get("reviewer");
  const notes = params.get("notes");

  if (reviewer) {
    result.reviewer = reviewer;
  }

  if (notes) {
    result.notes = notes;
  }

  return result;
}

function notFound(runId: string): never {
  throw new HttpError(404, `Run not found: ${runId}`);
}

function normalizeError(error: unknown): HttpError {
  if (error instanceof HttpError) {
    return error;
  }

  const maybeZodError = error as {
    issues?: Array<{ message?: string | undefined }> | undefined;
    name?: string | undefined;
  };

  if (maybeZodError?.name === "ZodError" && Array.isArray(maybeZodError.issues)) {
    return new HttpError(
      400,
      maybeZodError.issues
        .map((issue) => issue.message)
        .filter((message): message is string => typeof message === "string" && message.length > 0)
        .join("; "),
    );
  }

  if (error instanceof Error) {
    if (error.message.startsWith("Run not found:")) {
      return new HttpError(404, error.message);
    }

    if (error.message.includes("prototype target and cannot start runs yet")) {
      return new HttpError(400, error.message);
    }

    if (error.message.includes("does not have an approved publish_action")) {
      return new HttpError(409, error.message);
    }

    if (
      error.message.includes("not awaiting manual approval") ||
      error.message.includes("already has a recorded manual decision") ||
      error.message.includes("has no recorded manual decision")
    ) {
      return new HttpError(409, error.message);
    }

    if (error.message.includes("Expected destination page to include required field")) {
      return new HttpError(502, error.message);
    }

    if (error.message.includes("Executable doesn't exist")) {
      return new HttpError(
        503,
        "Playwright browser is not installed. Run `npx playwright install chromium` and try again.",
      );
    }

    return new HttpError(500, error.message);
  }

  return new HttpError(500, "Unknown error");
}

export function createDashboardServer(options: DashboardAppOptions): HttpServer {
  const plugin =
    options.plugin ??
    registerKunpengPlugin({
      dataDir: options.dataDir,
    });
  const publishAdapter =
    options.publishAdapter ??
    new PlaywrightPublishAdapter({
      headless: false,
      keepOpen: true,
      slowMoMs: 30,
    });

  return createServer(async (request, response) => {
    const url = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? `localhost:${options.port}`}`,
    );

    try {
      if (url.pathname === "/health") {
        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(plugin.routes.health.get(), null, 2));
        return;
      }

      if (url.pathname === "/publish-demo") {
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
        });
        response.end(
          renderPublishDemoPage({
            runId: url.searchParams.get("runId") ?? undefined,
            title: url.searchParams.get("title") ?? undefined,
            body: url.searchParams.get("body") ?? undefined,
          }),
        );
        return;
      }

      if (url.pathname === "/publish-studio") {
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
        });
        response.end(
          renderPublishStudioPage({
            runId: url.searchParams.get("runId") ?? undefined,
            title: url.searchParams.get("title") ?? undefined,
            body: url.searchParams.get("body") ?? undefined,
          }),
        );
        return;
      }

      if (url.pathname === "/runs/start" && request.method === "POST") {
        const input = await readStartRunInputFromRequest(request);
        const started = plugin.routes.runs.start(input);

        response.writeHead(303, {
          location: `/runs/${encodeURIComponent(started.runId)}`,
        });
        response.end();
        return;
      }

      if (url.pathname.startsWith("/runs/") && url.pathname.endsWith("/publish/open") && request.method === "POST") {
        const runId = decodeURIComponent(
          url.pathname.slice("/runs/".length, url.pathname.length - "/publish/open".length),
        );
        const replay = plugin.routes.replay.get(runId);
        const approval = plugin.routes.approvals.get(runId);

        if (approval.status !== "approved") {
          throw new HttpError(409, `Run ${runId} must be manually approved before opening publish draft.`);
        }

        const draft = buildPublishDraftInput(
          replay,
          `http://${request.headers.host ?? `localhost:${options.port}`}`,
        );
        await publishAdapter.openDraft(draft);

        response.writeHead(303, {
          location: `/runs/${encodeURIComponent(runId)}`,
        });
        response.end();
        return;
      }

      if (url.pathname.startsWith("/runs/") && url.pathname.endsWith("/rerun") && request.method === "POST") {
        const runId = decodeURIComponent(
          url.pathname.slice("/runs/".length, url.pathname.length - "/rerun".length),
        );
        const started = plugin.routes.runs.rerun(runId);

        response.writeHead(303, {
          location: `/runs/${encodeURIComponent(started.runId)}`,
        });
        response.end();
        return;
      }

      if (url.pathname.startsWith("/approvals/") && request.method === "POST") {
        const runId = decodeURIComponent(url.pathname.slice("/approvals/".length));
        const input = await readApprovalInput(request);
        plugin.routes.approvals.decide(runId, input);

        response.writeHead(303, {
          location: `/runs/${encodeURIComponent(runId)}`,
        });
        response.end();
        return;
      }

      if (url.pathname.startsWith("/exports/")) {
        const suffix = url.pathname.slice("/exports/".length);
        const separator = suffix.lastIndexOf("/");

        if (separator > 0) {
          const runId = decodeURIComponent(suffix.slice(0, separator));
          const record = plugin.routes.runs.get(runId);

          if (!record) {
            notFound(runId);
          }

          const fileName = suffix.slice(separator + 1);
          const replay = plugin.routes.replay.get(runId);

          if (fileName === "replay.json") {
            response.writeHead(200, {
              "content-type": "application/json; charset=utf-8",
              "content-disposition": `attachment; filename="${runId}-replay.json"`,
            });
            response.end(buildReplayJson(replay));
            return;
          }

          if (fileName === "artifacts.json") {
            response.writeHead(200, {
              "content-type": "application/json; charset=utf-8",
              "content-disposition": `attachment; filename="${runId}-artifacts.json"`,
            });
            response.end(buildArtifactsJson(replay));
            return;
          }

          if (fileName === "timeline.md") {
            response.writeHead(200, {
              "content-type": "text/markdown; charset=utf-8",
              "content-disposition": `attachment; filename="${runId}-timeline.md"`,
            });
            response.end(buildTimelineMarkdown(replay));
            return;
          }
        }
      }

      if (url.pathname === "/") {
        const approvalFilter = parseRunApprovalFilter(url.searchParams.get("approval"));
        const modeFilter = parseRunModeFilter(url.searchParams.get("mode"));
        const targetFilter = parseRunTargetFilter(url.searchParams.get("target"));
        const runs = plugin.routes.runs.list().runs;
        const filteredRuns = filterRuns(runs, {
          approval: approvalFilter,
          mode: modeFilter,
          target: targetFilter,
        });
        const baseUrl = `http://${request.headers.host ?? `localhost:${options.port}`}`;
        const runMatrix = filteredRuns.map((run) =>
          buildRunMatrixItem(
            run,
            plugin.routes.replay.get(run.runId),
            baseUrl,
          ),
        );

        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
        });
        response.end(
          renderRunsPage({
            runs: runMatrix,
            approvals: plugin.routes.approvals.list().approvals,
            approvalCounts: countRunsByApprovalStatus(runs),
            approvalFilter,
            modeFilter,
            publishTargets: listPublishTargets(),
            targetFilter,
            totalRuns: runs.length,
            dataDir: options.dataDir,
            port: options.port,
          }),
        );
        return;
      }

      if (url.pathname.startsWith("/targets/")) {
        const targetKey = decodeURIComponent(url.pathname.slice("/targets/".length));
        const target = getPublishTargetDefinition(targetKey);
        const view = buildPublishTargetDetailView(
          target,
          `http://${request.headers.host ?? `localhost:${options.port}`}`,
        );

        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
        });
        response.end(
          renderPublishTargetDetailPage({
            targets: listPublishTargets(),
            view,
          }),
        );
        return;
      }

      if (url.pathname.startsWith("/runs/")) {
        const runId = decodeURIComponent(url.pathname.slice("/runs/".length));
        const record = plugin.routes.runs.get(runId);

        if (!record) {
          notFound(runId);
        }

        const replay = plugin.routes.replay.get(runId);

        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
        });
        response.end(
          renderReplayPage({
            baseUrl: `http://${request.headers.host ?? `localhost:${options.port}`}`,
            replay,
            dbPath: record.dbPath,
            approval: plugin.routes.approvals.get(runId),
          }),
        );
        return;
      }

      if (url.pathname === "/api/runs") {
        if (request.method === "POST") {
          const input = await readStartRunInputFromRequest(request);
          const started = plugin.routes.runs.start(input);

          response.writeHead(201, {
            "content-type": "application/json; charset=utf-8",
          });
          response.end(JSON.stringify(started, null, 2));
          return;
        }

        const approvalFilter = parseRunApprovalFilter(url.searchParams.get("approval"));
        const modeFilter = parseRunModeFilter(url.searchParams.get("mode"));
        const targetFilter = parseRunTargetFilter(url.searchParams.get("target"));
        const runs = plugin.routes.runs.list().runs;
        const filteredRuns = filterRuns(runs, {
          approval: approvalFilter,
          mode: modeFilter,
          target: targetFilter,
        });

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(
          JSON.stringify(
            {
              runs: filteredRuns,
              filter: {
                approval: approvalFilter,
                mode: modeFilter,
                target: targetFilter,
              },
              totalRuns: runs.length,
            },
            null,
            2,
          ),
        );
        return;
      }

      if (url.pathname === "/api/publish-targets") {
        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(
          JSON.stringify(
            {
              defaultTargetKey: DEFAULT_PUBLISH_TARGET_KEY,
              startableTargetKeys: listStartablePublishTargets().map((target) => target.key),
              targets: listPublishTargets().map((target) => ({
                ...target,
                presentation: describePublishTarget(target),
              })),
            },
            null,
            2,
          ),
        );
        return;
      }

      if (url.pathname.startsWith("/api/publish-targets/")) {
        const targetKey = decodeURIComponent(url.pathname.slice("/api/publish-targets/".length));
        const target = getPublishTargetDefinition(targetKey);
        const view = buildPublishTargetDetailView(
          target,
          `http://${request.headers.host ?? `localhost:${options.port}`}`,
        );

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(
          JSON.stringify(
            {
              ...target,
              destinationUrl: view.destinationUrl,
              presentation: describePublishTarget(target),
              sampleDraft: view.sampleDraft,
              samplePrefillUrl: view.samplePrefillUrl,
            },
            null,
            2,
          ),
        );
        return;
      }

      if (url.pathname.startsWith("/api/runs/") && url.pathname.endsWith("/rerun") && request.method === "POST") {
        const runId = decodeURIComponent(
          url.pathname.slice("/api/runs/".length, url.pathname.length - "/rerun".length),
        );
        const started = plugin.routes.runs.rerun(runId);

        response.writeHead(201, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(started, null, 2));
        return;
      }

      if (url.pathname.startsWith("/api/runs/") && url.pathname.endsWith("/publish/open") && request.method === "POST") {
        const runId = decodeURIComponent(
          url.pathname.slice("/api/runs/".length, url.pathname.length - "/publish/open".length),
        );
        const replay = plugin.routes.replay.get(runId);
        const approval = plugin.routes.approvals.get(runId);

        if (approval.status !== "approved") {
          throw new HttpError(409, `Run ${runId} must be manually approved before opening publish draft.`);
        }

        const draft = buildPublishDraftInput(
          replay,
          `http://${request.headers.host ?? `localhost:${options.port}`}`,
        );
        const result = await publishAdapter.openDraft(draft);

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(result, null, 2));
        return;
      }

      if (url.pathname === "/api/approvals") {
        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(plugin.routes.approvals.list(), null, 2));
        return;
      }

      if (url.pathname.startsWith("/api/approvals/")) {
        const runId = decodeURIComponent(url.pathname.slice("/api/approvals/".length));

        if (!plugin.routes.runs.get(runId)) {
          notFound(runId);
        }

        if (request.method === "POST") {
          const input = await readApprovalInput(request);
          const result = plugin.routes.approvals.decide(runId, input);

          response.writeHead(201, {
            "content-type": "application/json; charset=utf-8",
          });
          response.end(JSON.stringify(result, null, 2));
          return;
        }

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(plugin.routes.approvals.get(runId), null, 2));
        return;
      }

      if (url.pathname.startsWith("/api/replay/")) {
        const runId = decodeURIComponent(url.pathname.slice("/api/replay/".length));

        if (!plugin.routes.runs.get(runId)) {
          notFound(runId);
        }

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify(plugin.routes.replay.get(runId), null, 2));
        return;
      }

      response.writeHead(404, {
        "content-type": "text/plain; charset=utf-8",
      });
      response.end("Not Found");
    } catch (error) {
      const normalized = normalizeError(error);

      response.writeHead(normalized.statusCode, {
        "content-type": "text/plain; charset=utf-8",
      });
      response.end(normalized.message);
    }
  });
}

export function startDashboardServer(options: DashboardAppOptions): HttpServer {
  const server = createDashboardServer(options);

  server.listen(options.port, () => {
    console.log(`Kunpeng dashboard listening on http://localhost:${options.port}`);
    console.log(`Data dir: ${options.dataDir}`);
  });

  return server;
}
