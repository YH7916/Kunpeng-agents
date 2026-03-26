import { z } from "zod";

export interface PublishDraftProfile {
  footerStyle: "compact" | "full" | "none";
  supportStyle: "bullets" | "lines" | "none";
  titleSource: "draft-first" | "hero-first";
}

export interface PublishTargetQueryParams {
  body: string;
  runId?: string | undefined;
  title: string;
}

export type PublishTargetQueryDefaults = Record<string, string>;

export interface PublishTargetDefinition {
  availability: "active" | "prototype";
  destinationKind: "absolute" | "local";
  draftProfile: PublishDraftProfile;
  bodySelector?: string | undefined;
  destinationPath: string;
  key: string;
  label: string;
  notes?: string | undefined;
  prefillStrategy: "dom-selectors" | "query-params";
  queryDefaults?: PublishTargetQueryDefaults | undefined;
  queryParams?: PublishTargetQueryParams | undefined;
  runIdSelector?: string | undefined;
  supportsRunId: boolean;
  titleSelector?: string | undefined;
}

export interface PublishTargetOverrides {
  bodySelector?: string | undefined;
  destinationPath?: string | undefined;
  queryDefaults?: PublishTargetQueryDefaults | undefined;
  queryParams?: PublishTargetQueryParams | undefined;
  runIdSelector?: string | undefined;
  targetLabel?: string | undefined;
  titleSelector?: string | undefined;
}

export const DEFAULT_PUBLISH_TARGET_KEY = "local-demo";

export const publishTargetDefinitions = {
  "local-demo": {
    availability: "active",
    destinationKind: "local",
    draftProfile: {
      footerStyle: "full",
      supportStyle: "bullets",
      titleSource: "hero-first",
    },
    prefillStrategy: "dom-selectors",
    key: "local-demo",
    label: "Local Publish Demo",
    destinationPath: "/publish-demo",
    titleSelector: 'input[name="title"]',
    bodySelector: 'textarea[name="body"]',
    runIdSelector: 'input[name="runId"]',
    supportsRunId: true,
  },
  "local-studio": {
    availability: "active",
    destinationKind: "local",
    draftProfile: {
      footerStyle: "compact",
      supportStyle: "lines",
      titleSource: "hero-first",
    },
    prefillStrategy: "dom-selectors",
    key: "local-studio",
    label: "Local Publish Studio",
    destinationPath: "/publish-studio",
    titleSelector: 'input[data-field="headline"]',
    bodySelector: 'textarea[data-field="content"]',
    supportsRunId: false,
  },
  "github-issue-draft": {
    availability: "prototype",
    destinationKind: "absolute",
    draftProfile: {
      footerStyle: "none",
      supportStyle: "none",
      titleSource: "draft-first",
    },
    prefillStrategy: "query-params",
    key: "github-issue-draft",
    label: "GitHub Issue Draft",
    notes: "Prototype GitHub issue target using title/body URL query prefill on the new issue page.",
    destinationPath: "https://github.com/octocat/Hello-World/issues/new",
    queryDefaults: {
      labels: "enhancement,triage",
      template: "feature_request.yml",
    },
    queryParams: {
      title: "title",
      body: "body",
    },
    supportsRunId: false,
  },
} satisfies Record<string, PublishTargetDefinition>;

const publishTargetKeys = Object.keys(publishTargetDefinitions) as [
  keyof typeof publishTargetDefinitions,
  ...(keyof typeof publishTargetDefinitions)[],
];

export const publishTargetKeySchema = z.enum(publishTargetKeys);

export type PublishTargetKey = z.infer<typeof publishTargetKeySchema>;

export function getPublishTargetDefinition(targetKey: string): PublishTargetDefinition {
  return publishTargetDefinitions[publishTargetKeySchema.parse(targetKey)];
}

export function listPublishTargets(): PublishTargetDefinition[] {
  return Object.values(publishTargetDefinitions);
}

export function listStartablePublishTargets(): PublishTargetDefinition[] {
  return listPublishTargets().filter((target) => target.availability === "active");
}

function readOverride(value: string | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readQueryDefaults(value: PublishTargetQueryDefaults | undefined): PublishTargetQueryDefaults | undefined {
  if (!value) {
    return undefined;
  }

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => entry[0].length > 0 && typeof entry[1] === "string" && entry[1].length > 0,
  );

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function resolvePublishTarget(
  targetKey: string,
  overrides: PublishTargetOverrides = {},
): PublishTargetDefinition {
  const target = getPublishTargetDefinition(targetKey);

  return {
    ...target,
    bodySelector: readOverride(overrides.bodySelector) ?? target.bodySelector,
    destinationPath: readOverride(overrides.destinationPath) ?? target.destinationPath,
    label: readOverride(overrides.targetLabel) ?? target.label,
    queryDefaults: readQueryDefaults(overrides.queryDefaults) ?? target.queryDefaults,
    queryParams: overrides.queryParams ?? target.queryParams,
    runIdSelector: target.supportsRunId ? (readOverride(overrides.runIdSelector) ?? target.runIdSelector) : undefined,
    titleSelector: readOverride(overrides.titleSelector) ?? target.titleSelector,
  };
}

export function ensurePublishTargetStartable(targetKey: string): PublishTargetDefinition {
  const target = getPublishTargetDefinition(targetKey);

  if (target.availability !== "active") {
    throw new Error(`Publish target ${targetKey} is a prototype target and cannot start runs yet.`);
  }

  return target;
}

export function resolvePublishTargetDestination(target: PublishTargetDefinition, baseUrl: string): string {
  if (target.destinationKind === "absolute") {
    return target.destinationPath;
  }

  return new URL(target.destinationPath, baseUrl).toString();
}

export function resolvePublishTargetPrefillUrl(
  target: PublishTargetDefinition,
  baseUrl: string,
  input: {
    body: string;
    runId?: string | undefined;
    title: string;
  },
): string {
  const destinationUrl = resolvePublishTargetDestination(target, baseUrl);

  if (target.prefillStrategy !== "query-params" || !target.queryParams) {
    return destinationUrl;
  }

  const url = new URL(destinationUrl);

  for (const [key, value] of Object.entries(target.queryDefaults ?? {})) {
    url.searchParams.set(key, value);
  }

  url.searchParams.set(target.queryParams.title, input.title);
  url.searchParams.set(target.queryParams.body, input.body);

  if (target.queryParams.runId && typeof input.runId === "string" && input.runId.length > 0) {
    url.searchParams.set(target.queryParams.runId, input.runId);
  }

  return url.toString();
}
