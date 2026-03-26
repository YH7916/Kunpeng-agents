import { z } from "zod";

export const approvalVerdictSchema = z.enum(["approved", "rejected"]);
export const approvalStatusSchema = z.enum(["pending", "approved", "rejected", "not_required"]);

export const approvalItemSchema = z.object({
  runId: z.string().min(1),
  status: approvalStatusSchema,
  publishActionId: z.string().min(1).optional(),
  reviewer: z.string().min(1).optional(),
  notes: z.string().min(1).optional(),
  decidedAt: z.string().min(1).optional(),
});

export const approvalDecisionInputSchema = z.object({
  verdict: approvalVerdictSchema,
  reviewer: z.string().trim().min(1).default("operator"),
  notes: z.string().trim().optional(),
});

export const listApprovalsResultSchema = z.object({
  approvals: z.array(approvalItemSchema),
});

export type ApprovalVerdict = z.infer<typeof approvalVerdictSchema>;
export type ApprovalStatus = z.infer<typeof approvalStatusSchema>;
export type ApprovalItem = z.infer<typeof approvalItemSchema>;
export type ApprovalDecisionInput = z.infer<typeof approvalDecisionInputSchema>;
export type ListApprovalsResult = z.infer<typeof listApprovalsResultSchema>;

