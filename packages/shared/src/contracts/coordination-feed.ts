import { z } from "zod";

import { modeSchema } from "../schemas/mode.js";

export const coordinationFocusSchema = z.object({
  kind: z.enum(["actor", "artifact"]),
  target: z.string().min(1),
  reason: z.string().min(1),
});

export const coordinationHintSchema = z.object({
  agentId: z.string().min(1),
  action: z.string().min(1),
  priority: z.number(),
});

export const coordinationArtifactSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  producer: z.string().min(1),
  status: z.enum(["pending", "approved", "rejected"]),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const coordinationEvaluationSchema = z.object({
  agentId: z.string().min(1),
  score: z.number(),
  reasons: z.array(z.string().min(1)).default([]),
  breakdown: z.record(z.string(), z.number()).default({}),
});

export const shapeDirectiveSchema = z.object({
  mode: modeSchema,
  priority: z.enum(["explore", "converge", "archive"]),
  preferredActor: z.string().min(1),
  contextPolicy: z.enum(["local", "compressed", "frozen"]),
});

export const coordinationEnvelopePayloadSchema = z.object({
  currentForm: modeSchema,
  coordinationFocus: coordinationFocusSchema.optional(),
  suggestedActions: z.array(coordinationHintSchema).default([]),
  artifacts: z.array(coordinationArtifactSchema).default([]),
  shapeDirective: shapeDirectiveSchema,
  electionResult: z
    .object({
      evaluations: z.array(coordinationEvaluationSchema).default([]),
    })
    .default({ evaluations: [] }),
});

export const coordinationEnvelopeMetaSchema = z.object({
  connectedAgents: z.number().int().nonnegative(),
  observers: z.number().int().nonnegative(),
  timestamp: z.string().min(1),
});

export const coordinationEnvelopeSchema = z.object({
  type: z.literal("coordination"),
  payload: coordinationEnvelopePayloadSchema,
  meta: coordinationEnvelopeMetaSchema,
});

export type CoordinationFocusContract = z.infer<typeof coordinationFocusSchema>;
export type CoordinationHintContract = z.infer<typeof coordinationHintSchema>;
export type CoordinationArtifactContract = z.infer<typeof coordinationArtifactSchema>;
export type CoordinationEvaluationContract = z.infer<typeof coordinationEvaluationSchema>;
export type CoordinationEnvelopePayload = z.infer<typeof coordinationEnvelopePayloadSchema>;
export type CoordinationEnvelopeMeta = z.infer<typeof coordinationEnvelopeMetaSchema>;
export type CoordinationEnvelope = z.infer<typeof coordinationEnvelopeSchema>;
