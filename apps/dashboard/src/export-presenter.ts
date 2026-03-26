import type { ReplayPayload } from "@kunpeng/core";

import { buildReplayView } from "./replay-view.js";

const DEFAULT_EXPORT_BASE_URL = "http://localhost:3000";

function escapeMarkdown(value: string): string {
  return value.replaceAll("|", "\\|");
}

export function buildArtifactsExportPayload(
  replay: ReplayPayload,
  baseUrl = DEFAULT_EXPORT_BASE_URL,
) {
  const view = buildReplayView(replay, baseUrl);

  return {
    run: {
      id: replay.run.id,
      mode: replay.run.mode,
      status: replay.run.status,
      publishTargetKey: replay.run.publishTargetKey,
      publishTargetLabel: view.publishTargetLabel,
      modeJourneyLabel: view.modeJourneyLabel,
      leadSummary: view.leadSummary,
      artifactCount: view.artifactCount,
      eventCount: view.eventCount,
      publishSnapshot: view.publishSnapshot,
    },
    approvals: view.approvalHistory,
    artifacts: replay.artifacts,
    artifactView: view.artifacts,
  };
}

export function buildTimelineMarkdownLines(
  replay: ReplayPayload,
  baseUrl = DEFAULT_EXPORT_BASE_URL,
): string[] {
  const view = buildReplayView(replay, baseUrl);

  return [
    `# Kunpeng Replay ${replay.run.id}`,
    "",
    `- Status: ${replay.run.status}`,
    `- Mode: ${replay.run.mode}`,
    `- Mode journey: ${view.modeJourneyLabel}`,
    `- Publish target: ${view.publishTargetLabel}`,
    `- Lead history: ${view.leadSummary}`,
    `- Summary: ${replay.run.summary}`,
    ...(view.publishSnapshot
      ? [
          `- Resolved destination: ${view.publishSnapshot.destinationUrl}`,
          `- Draft title: ${view.publishSnapshot.title}`,
        ]
      : []),
    "",
    "## Artifacts",
    "",
    "| Type | Version | Status | Producer | Title |",
    "| --- | --- | --- | --- | --- |",
    ...view.artifacts.map(
      (artifact) =>
        `| ${escapeMarkdown(artifact.type)} | ${artifact.version} | ${escapeMarkdown(
          artifact.status,
        )} | ${escapeMarkdown(artifact.producer)} | ${escapeMarkdown(artifact.title)} |`,
    ),
    "",
    "## Approval History",
    "",
    ...(view.approvalHistory.length === 0
      ? ["- No manual approval history."]
      : view.approvalHistory.map(
          (decision) =>
            `- ${decision.createdAt} · ${decision.status} · ${decision.reviewer} · ${decision.targetArtifactId}${
              decision.notes ? ` · ${decision.notes}` : ""
            }`,
        )),
    "",
    "## Timeline",
    "",
    ...replay.timeline.map((entry) => `- ${entry.at} · ${entry.actor} · ${entry.summary}`),
  ];
}
