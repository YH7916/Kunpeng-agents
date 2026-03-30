import { describe, expect, it } from "vitest";

import { createInterviewCopilotDevLaunch, createInterviewCopilotDevPlan } from "./dev.js";

describe("createInterviewCopilotDevPlan", () => {
  it("builds a local dev stack with server, bridge claw, and dashboard", () => {
    const plan = createInterviewCopilotDevPlan({
      serverPort: 8080,
      bridgeUrl: "ws://127.0.0.1:3001",
      bridgeCwd: "D:\\Projects\\Interview-Copilot\\bridge",
      dashboardPort: 4173,
      clawId: "nanobot-gateway",
    });

    expect(plan.steps).toHaveLength(4);
    expect(plan.steps[0]?.label).toContain("协调服务器");
    expect(plan.steps[1]?.cwd).toBe("D:\\Projects\\Interview-Copilot\\bridge");
    expect(plan.steps[2]?.command).toContain("bridge interview-copilot");
    expect(plan.dashboardUrl).toBe("http://127.0.0.1:4173");
  });

  it("builds a PowerShell launch invocation for the one-click stack", () => {
    const launch = createInterviewCopilotDevLaunch({
      serverPort: 8080,
      bridgeUrl: "ws://127.0.0.1:3001",
      bridgeCwd: "D:\\Projects\\Interview-Copilot\\bridge",
      dashboardPort: 4173,
      clawId: "nanobot-gateway",
      token: "secret-token",
    });

    expect(launch.command).toBe("powershell");
    expect(launch.args).toContain("-ExecutionPolicy");
    expect(launch.args).toContain("Bypass");
    expect(launch.args.some((arg) => arg.includes("start-interview-copilot-dev.ps1"))).toBe(true);
    expect(launch.args).toContain("-BridgeUrl");
    expect(launch.args).toContain("ws://127.0.0.1:3001");
    expect(launch.args).toContain("-Token");
    expect(launch.args).toContain("secret-token");
  });
});
