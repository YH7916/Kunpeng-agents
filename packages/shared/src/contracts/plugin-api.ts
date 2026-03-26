import { z } from "zod";

import { DEFAULT_PUBLISH_TARGET_KEY, publishTargetKeySchema } from "../constants/publish-targets.js";
import { approvalStatusSchema } from "./approval-api.js";
import { modeSchema, runStatusSchema } from "../schemas/mode.js";

export const pluginRunRecordSchema = z.object({
  runId: z.string().min(1),
  status: runStatusSchema,
  mode: modeSchema,
  publishTargetKey: publishTargetKeySchema.default(DEFAULT_PUBLISH_TARGET_KEY),
  summary: z.string().min(1),
  createdAt: z.string().min(1),
  dbPath: z.string().min(1),
  approvalStatus: approvalStatusSchema.optional(),
});

export const startKunpengRunInputSchema = z.object({
  idea: z.string().min(1),
  publishTargetKey: publishTargetKeySchema.default(DEFAULT_PUBLISH_TARGET_KEY),
});

export const startKunpengRunResultSchema = z.object({
  runId: z.string().min(1),
  status: runStatusSchema,
  mode: modeSchema,
  publishTargetKey: publishTargetKeySchema.default(DEFAULT_PUBLISH_TARGET_KEY),
  summary: z.string().min(1),
  artifactCount: z.number().int().nonnegative(),
  eventCount: z.number().int().nonnegative(),
});

export const listKunpengRunsResultSchema = z.object({
  runs: z.array(pluginRunRecordSchema),
});

export type PluginRunRecord = z.infer<typeof pluginRunRecordSchema>;
export type StartKunpengRunInput = z.infer<typeof startKunpengRunInputSchema>;
export type StartKunpengRunResult = z.infer<typeof startKunpengRunResultSchema>;
export type ListKunpengRunsResult = z.infer<typeof listKunpengRunsResultSchema>;
