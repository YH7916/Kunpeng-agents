import { z } from "zod";

import { AGENT_IDS } from "../constants/agents.js";
import { DEFAULT_PUBLISH_TARGET_KEY, publishTargetKeySchema } from "../constants/publish-targets.js";
import { modeSchema, runStatusSchema } from "./mode.js";
import { leadWingSchema } from "./leadership.js";

export const runSchema = z.object({
  id: z.string().min(1),
  status: runStatusSchema,
  mode: modeSchema,
  idea: z.string().min(1),
  publishTargetKey: publishTargetKeySchema.default(DEFAULT_PUBLISH_TARGET_KEY),
  summary: z.string().min(1),
  activeLeadWing: leadWingSchema.optional(),
  touchedAgents: z.array(z.enum(AGENT_IDS)).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export type Run = z.infer<typeof runSchema>;
