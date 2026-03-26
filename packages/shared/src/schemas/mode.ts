import { z } from "zod";

export const modeSchema = z.enum(["kun", "peng", "roost"]);
export const runStatusSchema = z.enum(["active", "awaiting_approval", "completed", "failed"]);

export type Mode = z.infer<typeof modeSchema>;
export type RunStatus = z.infer<typeof runStatusSchema>;
