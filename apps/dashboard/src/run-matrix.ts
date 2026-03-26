import type { ReplayPayload } from "@kunpeng/core";
import type { PluginRunRecord } from "@kunpeng/shared";

import { buildReplayView } from "./replay-view.js";

export interface RunMatrixItem {
  artifactCount: number;
  eventCount: number;
  leadSummary: string;
  modeJourney: string[];
  publishTargetHref: string;
  publishTargetLabel: string;
  record: PluginRunRecord;
  touchedAgentsLabel: string;
}

export function buildRunMatrixItem(
  record: PluginRunRecord,
  replay: ReplayPayload,
  baseUrl: string,
): RunMatrixItem {
  const replayView = buildReplayView(replay, baseUrl);

  return {
    artifactCount: replayView.artifactCount,
    eventCount: replayView.eventCount,
    leadSummary: replayView.leadSummary,
    modeJourney: replay.modeJourney,
    publishTargetHref: `/targets/${encodeURIComponent(replayView.publishTargetKey)}`,
    publishTargetLabel: replayView.publishTargetLabel,
    record,
    touchedAgentsLabel:
      replay.run.touchedAgents.length > 0 ? replay.run.touchedAgents.join(" -> ") : "none",
  };
}
