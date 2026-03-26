import {
  describePublishTarget,
  resolvePublishTargetDestination,
  resolvePublishTargetPrefillUrl,
  type PublishTargetDefinition,
  type PublishTargetPresentation,
} from "@kunpeng/shared";

export interface PublishTargetDetailView {
  destinationUrl: string;
  presentation: PublishTargetPresentation;
  sampleDraft: {
    body: string;
    runId: string;
    title: string;
  };
  samplePrefillUrl: string;
  target: PublishTargetDefinition;
}

const SAMPLE_PREFILL = {
  title: "Kunpeng signal draft",
  body: [
    "Hero: Coordination emerges when artifacts stay legible.",
    "",
    "- replay remains inspectable",
    "- manual approval stays explicit",
    "- publish stays prefill-only",
  ].join("\n"),
  runId: "run_demo_signal_001",
};

export function buildPublishTargetDetailView(
  target: PublishTargetDefinition,
  baseUrl: string,
): PublishTargetDetailView {
  return {
    destinationUrl: resolvePublishTargetDestination(target, baseUrl),
    presentation: describePublishTarget(target),
    sampleDraft: SAMPLE_PREFILL,
    samplePrefillUrl: resolvePublishTargetPrefillUrl(target, baseUrl, SAMPLE_PREFILL),
    target,
  };
}
