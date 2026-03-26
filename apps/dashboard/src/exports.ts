import type { ReplayPayload } from "@kunpeng/core";

import { buildArtifactsExportPayload, buildTimelineMarkdownLines } from "./export-presenter.js";

export function buildReplayJson(replay: ReplayPayload): string {
  return JSON.stringify(replay, null, 2);
}

export function buildArtifactsJson(replay: ReplayPayload): string {
  return JSON.stringify(buildArtifactsExportPayload(replay), null, 2);
}

export function buildTimelineMarkdown(replay: ReplayPayload): string {
  return buildTimelineMarkdownLines(replay).join("\n");
}
