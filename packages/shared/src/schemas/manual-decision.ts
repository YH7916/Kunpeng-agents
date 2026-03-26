import { z } from "zod";

import { approvalVerdictSchema } from "../contracts/approval-api.js";

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export const manualDecisionPayloadSchema = z.object({
  verdict: approvalVerdictSchema,
  reviewer: z.string().min(1),
  notes: z.string().min(1).optional(),
  targetArtifactId: z.string().min(1),
});

export function createManualDecisionPayload(input: {
  verdict: z.infer<typeof approvalVerdictSchema>;
  reviewer: string;
  notes?: string | undefined;
  targetArtifactId: string;
}) {
  return manualDecisionPayloadSchema.parse({
    verdict: input.verdict,
    reviewer: input.reviewer,
    notes: readString(input.notes),
    targetArtifactId: input.targetArtifactId,
  });
}

export function resolveManualDecisionPayload(payload: Record<string, unknown>) {
  return manualDecisionPayloadSchema.parse({
    verdict: approvalVerdictSchema.parse(payload.verdict),
    reviewer: readString(payload.reviewer) ?? "unknown",
    notes: readString(payload.notes),
    targetArtifactId: readString(payload.targetArtifactId) ?? "unknown",
  });
}

export type ManualDecisionPayload = z.infer<typeof manualDecisionPayloadSchema>;
