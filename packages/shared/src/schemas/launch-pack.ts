import { z } from "zod";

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

export const launchPackPayloadSchema = z.object({
  heroLine: z.string().min(1),
  supportLines: z.array(z.string().min(1)).default([]),
  publishDraft: z.string().min(1),
  checklist: z.array(z.string().min(1)).min(3),
  polished: z.boolean().default(false),
});

const defaultChecklist = [
  "突出 artifact-first thesis",
  "解释 Kun / Peng / Roost",
  "说明 browser-assisted publish 只做预填",
];

export function resolveLaunchPackPayload(payload: Record<string, unknown>) {
  return launchPackPayloadSchema.parse({
    heroLine: readString(payload.heroLine) ?? "Kunpeng 把多 Agent 协作收束成可解释的 artifact 流。",
    supportLines: readStringArray(payload.supportLines) ?? [],
    publishDraft:
      readString(payload.publishDraft) ?? "Kunpeng 通过 artifact-first workflow 收敛对外发布草稿。",
    checklist: readStringArray(payload.checklist) ?? defaultChecklist,
    polished: payload.polished === true,
  });
}

export type LaunchPackPayload = z.infer<typeof launchPackPayloadSchema>;
