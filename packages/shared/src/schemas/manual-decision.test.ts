import { describe, expect, it } from "vitest";

import { createManualDecisionPayload, resolveManualDecisionPayload } from "./manual-decision.js";

describe("manual decision payload", () => {
  it("creates a strict payload for persisted decision artifacts", () => {
    const payload = createManualDecisionPayload({
      verdict: "approved",
      reviewer: "tester",
      notes: "Looks good.",
      targetArtifactId: "artifact_publish",
    });

    expect(payload.verdict).toBe("approved");
    expect(payload.reviewer).toBe("tester");
    expect(payload.targetArtifactId).toBe("artifact_publish");
  });

  it("resolves sparse payloads with safe fallbacks", () => {
    const payload = resolveManualDecisionPayload({
      verdict: "rejected",
    });

    expect(payload.verdict).toBe("rejected");
    expect(payload.reviewer).toBe("unknown");
    expect(payload.targetArtifactId).toBe("unknown");
    expect(payload.notes).toBeUndefined();
  });
});
