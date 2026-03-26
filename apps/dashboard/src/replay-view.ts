import type { ReplayPayload } from "@kunpeng/core";
import {
  composePublishDraftCopy,
  DEFAULT_PUBLISH_TARGET_KEY,
  describePublishTarget,
  getPublishTargetDefinition,
  getLatestArtifact,
  resolveLaunchPackPayload,
  resolveManualDecisionPayload,
  resolvePublishActionPayload,
  resolvePublishTarget,
  resolvePublishTargetPrefillUrl,
} from "@kunpeng/shared";

export interface ReplayApprovalHistoryItem {
  createdAt: string;
  notes: string | undefined;
  reviewer: string;
  status: "approved" | "rejected";
  targetArtifactId: string;
  title: string;
}

export interface ReplayArtifactViewItem {
  id: string;
  parentsLabel: string;
  producer: string;
  status: string;
  title: string;
  type: string;
  version: number;
}

export interface ReplayArtifactLineageItem {
  childIds: string[];
  childLabel: string;
  id: string;
  parentIds: string[];
  parentLabel: string;
  producer: string;
  relationSummary: string;
  status: string;
  title: string;
  type: string;
  version: number;
}

export interface ReplayViewModel {
  approvalHistory: ReplayApprovalHistoryItem[];
  artifacts: ReplayArtifactViewItem[];
  artifactEdgeCount: number;
  artifactLineage: ReplayArtifactLineageItem[];
  artifactCount: number;
  eventCount: number;
  leadSummary: string;
  modeJourneyLabel: string;
  publishSnapshot:
    | {
        body: string;
        bodySelector: string | undefined;
        destinationUrl: string;
        runId: string;
        runIdSelector: string | undefined;
        targetDetailHref: string;
        targetLabel: string;
        title: string;
        titleSelector: string | undefined;
      }
    | undefined;
  publishTargetAvailability: "active" | "prototype";
  publishTargetDraftProfileLabel: string;
  publishTargetFooterLabel: string;
  publishTargetKey: string;
  publishTargetLabel: string;
  publishTargetNotes: string | undefined;
  publishTargetPrefillBindingLabel: string;
  publishTargetPrefillStrategyLabel: string;
  publishTargetQueryDefaultsLabel: string;
  publishTargetSupportLabel: string;
  publishTargetSupportsRunId: boolean;
  publishTargetTypeLabel: string;
}

function buildArtifactLineage(replay: ReplayPayload): ReplayArtifactLineageItem[] {
  const childMap = new Map<string, string[]>();

  for (const artifact of replay.artifacts) {
    for (const parentId of artifact.parents) {
      const existing = childMap.get(parentId);

      if (existing) {
        existing.push(artifact.id);
        continue;
      }

      childMap.set(parentId, [artifact.id]);
    }
  }

  return replay.artifacts.map((artifact) => {
    const childIds = childMap.get(artifact.id) ?? [];
    const parentLabel = artifact.parents.length > 0 ? artifact.parents.join(" -> ") : "run root";
    const childLabel = childIds.length > 0 ? childIds.join(" -> ") : "terminal artifact";

    return {
      childIds,
      childLabel,
      id: artifact.id,
      parentIds: artifact.parents,
      parentLabel,
      producer: artifact.producer,
      relationSummary:
        artifact.parents.length === 0
          ? "roots from run"
          : childIds.length === 0
            ? "lands as terminal artifact"
            : "feeds downstream artifacts",
      status: artifact.status,
      title: artifact.title,
      type: artifact.type,
      version: artifact.version,
    };
  });
}

function buildPublishSnapshot(
  replay: ReplayPayload,
  baseUrl: string,
): ReplayViewModel["publishSnapshot"] {
  const publishAction = getLatestArtifact(replay.artifacts, "publish_action");
  const launchPack = getLatestArtifact(replay.artifacts, "launch_pack");

  if (!publishAction || publishAction.status !== "approved" || !launchPack) {
    return undefined;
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
    body: copy.body,
    bodySelector: payload.prefillStrategy === "dom-selectors" ? payload.bodySelector : undefined,
    destinationUrl: resolvePublishTargetPrefillUrl(target, baseUrl, {
      title: copy.title,
      body: copy.body,
      runId: replay.run.id,
    }),
    runId: replay.run.id,
    runIdSelector: payload.prefillStrategy === "dom-selectors" ? payload.runIdSelector : undefined,
    targetDetailHref: `/targets/${encodeURIComponent(payload.targetKey)}`,
    targetLabel: payload.targetLabel,
    title: copy.title,
    titleSelector: payload.prefillStrategy === "dom-selectors" ? payload.titleSelector : undefined,
  };
}

export function buildReplayView(replay: ReplayPayload, baseUrl: string): ReplayViewModel {
  const publishAction = getLatestArtifact(replay.artifacts, "publish_action");
  const launchPack = getLatestArtifact(replay.artifacts, "launch_pack");
  const launchPackPayload = launchPack ? resolveLaunchPackPayload(launchPack.payload) : undefined;
  const publishTargetLabel = publishAction
    ? resolvePublishActionPayload({
        payload: publishAction.payload,
        targetKey: replay.run.publishTargetKey ?? DEFAULT_PUBLISH_TARGET_KEY,
        copyPreview: launchPackPayload?.publishDraft,
      }).targetLabel
    : "Publish Target";
  const publishTargetKey =
    publishAction
      ? resolvePublishActionPayload({
          payload: publishAction.payload,
          targetKey: replay.run.publishTargetKey ?? DEFAULT_PUBLISH_TARGET_KEY,
          copyPreview: launchPackPayload?.publishDraft,
        }).targetKey
      : replay.run.publishTargetKey ?? DEFAULT_PUBLISH_TARGET_KEY;
  const publishTarget = getPublishTargetDefinition(publishTargetKey);
  const publishTargetPresentation = describePublishTarget(publishTarget);

  return {
    approvalHistory: replay.artifacts
      .filter(
        (artifact) =>
          artifact.type === "decision" &&
          (artifact.status === "approved" || artifact.status === "rejected"),
      )
      .slice()
      .reverse()
      .map((artifact) => {
        const payload = resolveManualDecisionPayload(artifact.payload);

        return {
          createdAt: artifact.createdAt,
          notes: payload.notes,
          reviewer: payload.reviewer,
          status: artifact.status === "approved" ? "approved" : "rejected",
          targetArtifactId: payload.targetArtifactId,
          title: artifact.title,
        };
      }),
    artifacts: replay.artifacts.map((artifact) => ({
      id: artifact.id,
      parentsLabel: artifact.parents.join(", ") || "none",
      producer: artifact.producer,
      status: artifact.status,
      title: artifact.title,
      type: artifact.type,
      version: artifact.version,
    })),
    artifactEdgeCount: replay.edges.length,
    artifactLineage: buildArtifactLineage(replay),
    artifactCount: replay.artifacts.length,
    eventCount: replay.events.length,
    leadSummary:
      replay.leadHistory.length > 0
        ? replay.leadHistory.map((lead) => `${lead.agentId} (${lead.score})`).join(" -> ")
        : "none",
    modeJourneyLabel: replay.modeJourney.join(" -> "),
    publishSnapshot: buildPublishSnapshot(replay, baseUrl),
    publishTargetAvailability: publishTarget.availability,
    publishTargetDraftProfileLabel: publishTargetPresentation.titlePolicyLabel,
    publishTargetFooterLabel: publishTargetPresentation.footerPolicyLabel,
    publishTargetKey,
    publishTargetLabel,
    publishTargetNotes: publishTarget.notes,
    publishTargetPrefillBindingLabel: publishTargetPresentation.prefillBindingLabel,
    publishTargetPrefillStrategyLabel: publishTargetPresentation.prefillStrategyLabel,
    publishTargetQueryDefaultsLabel: publishTargetPresentation.queryDefaultsLabel,
    publishTargetSupportLabel: publishTargetPresentation.supportPolicyLabel,
    publishTargetSupportsRunId: publishTarget.supportsRunId,
    publishTargetTypeLabel: publishTargetPresentation.boundaryLabel,
  };
}
