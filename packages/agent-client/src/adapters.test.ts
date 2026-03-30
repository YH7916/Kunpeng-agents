import { describe, expect, it } from "vitest";

import {
  createExternalClawCapability,
  createNanobotCapability,
  createZeroClawCapability,
} from "./adapters.js";

describe("external claw capability builders", () => {
  it("builds a generic external claw capability with adapter metadata", () => {
    const capability = createExternalClawCapability({
      id: "bridge-worker",
      runtime: "generic",
      transport: "websocket",
      endpoint: "ws://127.0.0.1:9090",
      canProduce: ["message"],
      canConsume: ["command"],
      reliability: 0.8,
      labels: ["bridge"],
    });

    expect(capability.adapter?.runtime).toBe("generic");
    expect(capability.adapter?.endpoint).toBe("ws://127.0.0.1:9090");
  });

  it("provides a ZeroClaw MCP helper", () => {
    const capability = createZeroClawCapability({
      id: "zeroclaw-worker",
      canProduce: ["optimization_plan"],
      canConsume: ["task_prompt"],
      endpoint: "stdio://kunpeng-mcp",
    });

    expect(capability.adapter?.runtime).toBe("zeroclaw");
    expect(capability.adapter?.transport).toBe("mcp");
    expect(capability.adapter?.labels).toContain("zeroclaw");
  });

  it("provides a nanobot bridge helper", () => {
    const capability = createNanobotCapability({
      id: "nanobot-gateway",
      canProduce: ["message"],
      canConsume: ["reply"],
      endpoint: "ws://127.0.0.1:18820",
    });

    expect(capability.adapter?.runtime).toBe("nanobot");
    expect(capability.adapter?.transport).toBe("bridge-ws");
    expect(capability.adapter?.labels).toContain("nanobot");
  });
});
