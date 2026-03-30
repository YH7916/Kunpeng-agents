import { describe, expect, it } from "vitest";

import { parseCli } from "./index.js";

describe("parseCli", () => {
  it("parses interview-copilot bridge command", () => {
    const command = parseCli([
      "bridge",
      "interview-copilot",
      "--server",
      "ws://localhost:8080",
      "--bridge",
      "ws://127.0.0.1:3001",
      "--claw-id",
      "nanobot-gateway",
      "--token",
      "secret-token",
    ]);

    expect(command).toEqual({
      type: "bridge-interview-copilot",
      serverUrl: "ws://localhost:8080",
      bridgeUrl: "ws://127.0.0.1:3001",
      clawId: "nanobot-gateway",
      token: "secret-token",
    });
  });

  it("parses interview-copilot local dev command", () => {
    const command = parseCli([
      "dev",
      "interview-copilot",
      "--server-port",
      "8080",
      "--bridge-url",
      "ws://127.0.0.1:3001",
      "--bridge-cwd",
      "D:\\Projects\\Interview-Copilot\\bridge",
    ]);

    expect(command).toEqual({
      type: "dev-interview-copilot",
      serverPort: 8080,
      bridgeUrl: "ws://127.0.0.1:3001",
      bridgeCwd: "D:\\Projects\\Interview-Copilot\\bridge",
      dashboardPort: 4173,
      clawId: "nanobot-gateway",
    });
  });
});
