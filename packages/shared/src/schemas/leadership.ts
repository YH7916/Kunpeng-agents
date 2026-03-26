import { z } from "zod";

import { AGENT_IDS } from "../constants/agents.js";

export const leadScoreBreakdownSchema = z.object({
  dependencyCentrality: z.number(),
  crossDomainDegree: z.number(),
  externalIoWeight: z.number(),
  reworkPressure: z.number(),
  reliabilityScore: z.number(),
  churnPenalty: z.number(),
});

export const leadEvaluationSchema = z.object({
  agentId: z.enum(AGENT_IDS),
  score: z.number(),
  breakdown: leadScoreBreakdownSchema,
  reasons: z.array(z.string().min(1)).min(1),
});

export const leadWingSchema = z.object({
  agentId: z.enum(AGENT_IDS),
  score: z.number(),
  reasons: z.array(z.string().min(1)).min(1),
  promotedAt: z.string().min(1),
});

export type LeadScoreBreakdown = z.infer<typeof leadScoreBreakdownSchema>;
export type LeadEvaluation = z.infer<typeof leadEvaluationSchema>;
export type LeadWing = z.infer<typeof leadWingSchema>;

