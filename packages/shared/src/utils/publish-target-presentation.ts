import type { PublishTargetDefinition } from "../constants/publish-targets.js";

export interface PublishTargetSelectorBinding {
  field: "body" | "runId" | "title";
  label: string;
  selector: string | undefined;
  status: "not_used" | "required";
}

export interface PublishTargetQueryDefaultBinding {
  key: string;
  label: string;
  value: string;
}

export interface PublishTargetPrefillBinding {
  field: string;
  label: string;
  mode: "query-param" | "selector";
  value: string;
}

export interface PublishTargetPresentation {
  availabilityLabel: "active" | "prototype";
  boundaryChipLabel: string;
  boundaryLabel: string;
  footerPolicyLabel: string;
  prefillBindingLabel: string;
  prefillBindings: PublishTargetPrefillBinding[];
  prefillStrategyChipLabel: string;
  prefillStrategyLabel: string;
  queryDefaultBindings: PublishTargetQueryDefaultBinding[];
  queryDefaultsLabel: string;
  runIdChipLabel: string;
  runIdStatusLabel: string;
  selectorBindings: PublishTargetSelectorBinding[];
  startable: boolean;
  supportPolicyLabel: string;
  titleChipLabel: string;
  titlePolicyLabel: string;
}

function resolveBoundaryChipLabel(target: PublishTargetDefinition): string {
  return target.destinationKind === "local" ? "local sandbox" : "absolute url";
}

function resolveBoundaryLabel(target: PublishTargetDefinition): string {
  return target.destinationKind === "local" ? "local sandbox target" : "absolute url target";
}

function resolveRunIdChipLabel(target: PublishTargetDefinition): string {
  return target.supportsRunId ? "run id field" : "no run id field";
}

function resolveRunIdStatusLabel(target: PublishTargetDefinition): string {
  return target.supportsRunId ? "supported" : "not used";
}

function resolveTitleChipLabel(target: PublishTargetDefinition): string {
  return target.draftProfile.titleSource === "hero-first" ? "hero title" : "draft title";
}

function resolveTitlePolicyLabel(target: PublishTargetDefinition): string {
  return target.draftProfile.titleSource === "hero-first" ? "hero-led title" : "draft-led title";
}

function resolveSupportPolicyLabel(target: PublishTargetDefinition): string {
  if (target.draftProfile.supportStyle === "bullets") {
    return "bullet support";
  }

  if (target.draftProfile.supportStyle === "lines") {
    return "line support";
  }

  return "no support lines";
}

function resolveFooterPolicyLabel(target: PublishTargetDefinition): string {
  if (target.draftProfile.footerStyle === "full") {
    return "full footer";
  }

  if (target.draftProfile.footerStyle === "compact") {
    return "compact footer";
  }

  return "no footer";
}

function resolvePrefillStrategyChipLabel(target: PublishTargetDefinition): string {
  return target.prefillStrategy === "dom-selectors" ? "dom prefill" : "url query prefill";
}

function resolvePrefillStrategyLabel(target: PublishTargetDefinition): string {
  return target.prefillStrategy === "dom-selectors" ? "DOM selector prefill" : "URL query prefill";
}

function resolveQueryDefaults(target: PublishTargetDefinition): PublishTargetQueryDefaultBinding[] {
  return Object.entries(target.queryDefaults ?? {}).map(([key, value]) => ({
    key,
    label: `${key} default`,
    value,
  }));
}

function resolvePrefillBindings(target: PublishTargetDefinition): PublishTargetPrefillBinding[] {
  if (target.prefillStrategy === "query-params" && target.queryParams) {
    return Object.entries(target.queryParams)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0)
      .map<PublishTargetPrefillBinding>(([field, value]) => ({
        field,
        label: `${field} query`,
        mode: "query-param",
        value,
      }));
  }

  const bindings: PublishTargetPrefillBinding[] = [
    {
      field: "title",
      label: "title selector",
      mode: "selector",
      value: target.titleSelector ?? "not used",
    },
    {
      field: "body",
      label: "body selector",
      mode: "selector",
      value: target.bodySelector ?? "not used",
    },
    {
      field: "runId",
      label: "run id selector",
      mode: "selector",
      value: target.runIdSelector ?? "not used",
    },
  ];

  return bindings.filter((binding) => binding.value !== "not used" || binding.field === "runId");
}

export function describePublishTarget(target: PublishTargetDefinition): PublishTargetPresentation {
  const selectorsActive = target.prefillStrategy === "dom-selectors";
  const queryDefaultBindings = resolveQueryDefaults(target);
  const prefillBindings = resolvePrefillBindings(target);

  return {
    availabilityLabel: target.availability,
    boundaryChipLabel: resolveBoundaryChipLabel(target),
    boundaryLabel: resolveBoundaryLabel(target),
    footerPolicyLabel: resolveFooterPolicyLabel(target),
    prefillBindingLabel:
      prefillBindings.length > 0
        ? prefillBindings.map((binding) => `${binding.field}:${binding.value}`).join(" · ")
        : "none",
    prefillBindings,
    prefillStrategyChipLabel: resolvePrefillStrategyChipLabel(target),
    prefillStrategyLabel: resolvePrefillStrategyLabel(target),
    queryDefaultBindings,
    queryDefaultsLabel:
      queryDefaultBindings.length > 0
        ? queryDefaultBindings.map((binding) => `${binding.key}=${binding.value}`).join(" · ")
        : "none",
    runIdChipLabel: resolveRunIdChipLabel(target),
    runIdStatusLabel: resolveRunIdStatusLabel(target),
    selectorBindings: [
      {
        field: "title",
        label: "title selector",
        selector: target.titleSelector,
        status: selectorsActive ? "required" : "not_used",
      },
      {
        field: "body",
        label: "body selector",
        selector: target.bodySelector,
        status: selectorsActive ? "required" : "not_used",
      },
      {
        field: "runId",
        label: "run id selector",
        selector: target.runIdSelector,
        status: selectorsActive && target.supportsRunId ? "required" : "not_used",
      },
    ],
    startable: target.availability === "active",
    supportPolicyLabel: resolveSupportPolicyLabel(target),
    titleChipLabel: resolveTitleChipLabel(target),
    titlePolicyLabel: resolveTitlePolicyLabel(target),
  };
}
