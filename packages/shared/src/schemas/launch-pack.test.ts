import { describe, expect, it } from "vitest";

import { launchPackPayloadSchema, resolveLaunchPackPayload } from "./launch-pack.js";

describe("launch pack payload", () => {
  it("accepts a complete payload", () => {
    const payload = launchPackPayloadSchema.parse({
      heroLine: "Kunpeng lets coordination emerge.",
      supportLines: ["Artifacts flow", "Leads rotate"],
      publishDraft: "A replayable control plane for multi-agent work.",
      checklist: ["thesis", "mode", "boundary"],
      polished: true,
    });

    expect(payload.polished).toBe(true);
    expect(payload.supportLines).toHaveLength(2);
  });

  it("resolves sparse payloads with safe defaults", () => {
    const payload = resolveLaunchPackPayload({
      heroLine: "Fallback-ready launch pack",
      publishDraft: "Draft copy",
    });

    expect(payload.heroLine).toBe("Fallback-ready launch pack");
    expect(payload.supportLines).toEqual([]);
    expect(payload.checklist).toHaveLength(3);
    expect(payload.polished).toBe(false);
  });
});
