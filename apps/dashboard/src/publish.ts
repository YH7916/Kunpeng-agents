import type { ReplayPayload } from "@kunpeng/core";
import {
  composePublishDraftCopy,
  DEFAULT_PUBLISH_TARGET_KEY,
  getLatestArtifact,
  resolveLaunchPackPayload,
  resolvePublishActionPayload,
  resolvePublishTargetPrefillUrl,
  resolvePublishTarget,
} from "@kunpeng/shared";

import type { PublishDraftInput } from "@kunpeng/playwright-adapter";

export function buildPublishDraftInput(replay: ReplayPayload, baseUrl: string): PublishDraftInput {
  const publishAction = getLatestArtifact(replay.artifacts, "publish_action");
  const launchPack = getLatestArtifact(replay.artifacts, "launch_pack");

  if (!publishAction || publishAction.status !== "approved") {
    throw new Error(`Run ${replay.run.id} does not have an approved publish_action to prefill.`);
  }

  if (!launchPack) {
    throw new Error(`Run ${replay.run.id} does not have a launch_pack to prefill.`);
  }

  const launchPackPayload = resolveLaunchPackPayload(launchPack.payload);
  const payload = resolvePublishActionPayload({
    payload: publishAction.payload,
    targetKey: replay.run.publishTargetKey ?? DEFAULT_PUBLISH_TARGET_KEY,
    copyPreview: launchPackPayload.publishDraft,
  });
  const target = resolvePublishTarget(payload.targetKey, {
    bodySelector: payload.bodySelector,
    destinationPath: payload.destinationPath,
    queryDefaults: payload.queryDefaults,
    queryParams: payload.queryParams,
    runIdSelector: payload.runIdSelector,
    targetLabel: payload.targetLabel,
    titleSelector: payload.titleSelector,
  });
  const copy = composePublishDraftCopy({
    target,
    launchPack: launchPackPayload,
    runId: replay.run.id,
    modeJourney: replay.modeJourney,
  });

  return {
    bodySelector: payload.prefillStrategy === "dom-selectors" ? payload.bodySelector : undefined,
    destinationUrl: resolvePublishTargetPrefillUrl(target, baseUrl, {
      title: copy.title,
      body: copy.body,
      runId: replay.run.id,
    }),
    prefillStrategy: payload.prefillStrategy,
    runId: replay.run.id,
    runIdSelector: payload.prefillStrategy === "dom-selectors" ? payload.runIdSelector : undefined,
    targetLabel: payload.targetLabel,
    titleSelector: payload.prefillStrategy === "dom-selectors" ? payload.titleSelector : undefined,
    title: copy.title,
    body: copy.body,
  };
}
