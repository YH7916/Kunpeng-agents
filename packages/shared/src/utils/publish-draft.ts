import type { LaunchPackPayload } from "../schemas/launch-pack.js";
import type { PublishTargetDefinition } from "../constants/publish-targets.js";

export interface PublishDraftCopy {
  body: string;
  title: string;
}

function firstNonEmpty(values: string[]): string | undefined {
  return values.find((value) => value.trim().length > 0);
}

function buildModeJourneyLabel(modeJourney: string[]): string {
  return modeJourney.join(" -> ") || "kun";
}

export function composePublishDraftCopy(input: {
  launchPack: LaunchPackPayload;
  modeJourney: string[];
  runId: string;
  target: PublishTargetDefinition;
}): PublishDraftCopy {
  const modeJourneyLabel = buildModeJourneyLabel(input.modeJourney);
  const title =
    (input.target.draftProfile.titleSource === "draft-first"
      ? firstNonEmpty([input.launchPack.publishDraft, input.launchPack.heroLine])
      : firstNonEmpty([input.launchPack.heroLine, input.launchPack.publishDraft])) ??
    `Kunpeng Draft ${input.runId}`;

  const supportLines =
    input.target.draftProfile.supportStyle === "none"
      ? []
      : input.target.draftProfile.supportStyle === "lines"
        ? input.launchPack.supportLines
        : input.launchPack.supportLines.map((line) => `- ${line}`);

  const footerLines =
    input.target.draftProfile.footerStyle === "none"
      ? []
      : input.target.draftProfile.footerStyle === "compact"
        ? [`Journey: ${modeJourneyLabel}`]
        : [`Run: ${input.runId}`, `Mode journey: ${modeJourneyLabel}`];

  const body = [
    input.launchPack.publishDraft,
    supportLines.length > 0 ? "" : undefined,
    ...supportLines,
    footerLines.length > 0 ? "" : undefined,
    ...footerLines,
  ]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .join("\n");

  return {
    title,
    body,
  };
}
