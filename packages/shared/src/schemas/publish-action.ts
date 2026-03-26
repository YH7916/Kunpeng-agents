import { z } from "zod";

import {
  DEFAULT_PUBLISH_TARGET_KEY,
  resolvePublishTarget,
  type PublishTargetQueryDefaults,
  type PublishTargetOverrides,
  type PublishTargetQueryParams,
} from "../constants/publish-targets.js";

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const items = value.filter((item): item is string => typeof item === "string" && item.length > 0);
  return items.length > 0 ? items : undefined;
}

export const publishActionModeSchema = z.literal("prefill-only");
export const publishActionPrefillStrategySchema = z.enum(["dom-selectors", "query-params"]);

const publishActionQueryParamsSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  runId: z.string().min(1).optional(),
});
const publishActionQueryDefaultsSchema = z.record(z.string().min(1), z.string().min(1));

export const publishActionPayloadSchema = z.object({
  target: z.literal("browser-assisted publish"),
  targetKey: z.string().min(1),
  targetLabel: z.string().min(1),
  mode: publishActionModeSchema,
  prefillStrategy: publishActionPrefillStrategySchema,
  destination: z.string().min(1),
  destinationPath: z.string().min(1),
  titleSelector: z.string().min(1).optional(),
  bodySelector: z.string().min(1).optional(),
  runIdSelector: z.string().min(1).optional(),
  queryDefaults: publishActionQueryDefaultsSchema.optional(),
  queryParams: publishActionQueryParamsSchema.optional(),
  steps: z.array(z.string().min(1)).min(3),
  copyPreview: z.string().default(""),
}).superRefine((payload, context) => {
  if (payload.prefillStrategy === "dom-selectors") {
    if (typeof payload.titleSelector !== "string" || payload.titleSelector.length === 0) {
      context.addIssue({
        code: "custom",
        message: "DOM prefill strategy requires titleSelector.",
        path: ["titleSelector"],
      });
    }

    if (typeof payload.bodySelector !== "string" || payload.bodySelector.length === 0) {
      context.addIssue({
        code: "custom",
        message: "DOM prefill strategy requires bodySelector.",
        path: ["bodySelector"],
      });
    }
  }

  if (payload.prefillStrategy === "query-params" && !payload.queryParams) {
    context.addIssue({
      code: "custom",
      message: "Query-params prefill strategy requires queryParams.",
      path: ["queryParams"],
    });
  }
});

export interface ResolvePublishActionPayloadInput {
  copyPreview?: string | undefined;
  payload: Record<string, unknown>;
  targetKey?: string | undefined;
}

const defaultSteps = ["打开目标发布页面", "预填标题和正文草稿", "停在人工确认前，不自动提交"];

function readQueryParams(value: unknown): PublishTargetQueryParams | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const record = value as Record<string, unknown>;
  const title = readString(record.title);
  const body = readString(record.body);

  if (!title || !body) {
    return undefined;
  }

  return {
    title,
    body,
    runId: readString(record.runId),
  };
}

function readQueryDefaults(value: unknown): PublishTargetQueryDefaults | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const entries = Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, string] => entry[0].length > 0 && typeof entry[1] === "string" && entry[1].length > 0,
  );

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function createPublishActionPayload(input: {
  copyPreview: string;
  destination?: string | undefined;
  overrides?: PublishTargetOverrides | undefined;
  steps?: string[] | undefined;
  targetKey: string;
}) {
  const target = resolvePublishTarget(input.targetKey, input.overrides);

  return publishActionPayloadSchema.parse({
    target: "browser-assisted publish",
    targetKey: target.key,
    targetLabel: target.label,
    mode: "prefill-only",
    prefillStrategy: target.prefillStrategy,
    destination: input.destination ?? "GitHub issue draft",
    destinationPath: target.destinationPath,
    titleSelector: target.titleSelector,
    bodySelector: target.bodySelector,
    runIdSelector: target.runIdSelector,
    queryDefaults: target.queryDefaults,
    queryParams: target.queryParams,
    steps: input.steps ?? defaultSteps,
    copyPreview: input.copyPreview,
  });
}

export function resolvePublishActionPayload(input: ResolvePublishActionPayloadInput) {
  const targetKey = readString(input.payload.targetKey) ?? input.targetKey ?? DEFAULT_PUBLISH_TARGET_KEY;
  const target = resolvePublishTarget(targetKey, {
    bodySelector: readString(input.payload.bodySelector),
    destinationPath: readString(input.payload.destinationPath),
    queryDefaults: readQueryDefaults(input.payload.queryDefaults),
    queryParams: readQueryParams(input.payload.queryParams),
    runIdSelector: readString(input.payload.runIdSelector),
    targetLabel: readString(input.payload.targetLabel),
    titleSelector: readString(input.payload.titleSelector),
  });

  return publishActionPayloadSchema.parse({
    target: "browser-assisted publish",
    targetKey: target.key,
    targetLabel: target.label,
    mode: "prefill-only",
    prefillStrategy:
      input.payload.prefillStrategy === "query-params" || target.prefillStrategy === "query-params"
        ? "query-params"
        : "dom-selectors",
    destination: readString(input.payload.destination) ?? "GitHub issue draft",
    destinationPath: target.destinationPath,
    titleSelector: target.titleSelector,
    bodySelector: target.bodySelector,
    runIdSelector: target.runIdSelector,
    queryDefaults: readQueryDefaults(input.payload.queryDefaults) ?? target.queryDefaults,
    queryParams: target.queryParams,
    steps: readStringArray(input.payload.steps) ?? defaultSteps,
    copyPreview: readString(input.payload.copyPreview) ?? input.copyPreview ?? "",
  });
}

export type PublishActionMode = z.infer<typeof publishActionModeSchema>;
export type PublishActionPrefillStrategy = z.infer<typeof publishActionPrefillStrategySchema>;
export type PublishActionPayload = z.infer<typeof publishActionPayloadSchema>;
