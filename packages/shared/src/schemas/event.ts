import { z } from "zod";

import { ACTOR_IDS } from "../constants/agents.js";

export const EVENT_TYPES = [
  "run.started",
  "approval.requested",
  "artifact.created",
  "artifact.updated",
  "artifact.approved",
  "artifact.rejected",
  "mode.changed",
  "shape.updated",
  "lead.promoted",
  "lead.demoted",
  "gate.checked",
  "approval.recorded",
  "action.planned",
  "action.executed",
  "run.completed",
  "run.failed",
] as const;

export const systemEventSchema = z.object({
  id: z.string().min(1),
  runId: z.string().min(1),
  type: z.enum(EVENT_TYPES),
  actor: z.enum(ACTOR_IDS),
  artifactId: z.string().min(1).optional(),
  payload: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.string().min(1),
});

export type SystemEvent = z.infer<typeof systemEventSchema>;
export type SystemEventType = z.infer<typeof systemEventSchema.shape.type>;
