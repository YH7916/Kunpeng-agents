import { describe, expect, it } from "vitest";

import { createInterviewCopilotBridgeConfig } from "./bridge.js";

describe("createInterviewCopilotBridgeConfig", () => {
  it("creates a nanobot-style bridge config with stable defaults", () => {
    const config = createInterviewCopilotBridgeConfig({
      serverUrl: "ws://localhost:8080",
      bridgeUrl: "ws://127.0.0.1:3001",
      clawId: "nanobot-gateway",
      token: "bridge-token",
    });

    expect(config.capability.id).toBe("nanobot-gateway");
    expect(config.capability.adapter?.runtime).toBe("nanobot");
    expect(config.capability.adapter?.endpoint).toBe("ws://127.0.0.1:3001");
    expect(config.bridgeUrl).toBe("ws://127.0.0.1:3001");
    expect(config.token).toBe("bridge-token");
  });
});
