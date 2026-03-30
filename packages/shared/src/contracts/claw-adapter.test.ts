import { describe, expect, it } from "vitest";

import {
  externalClawDescriptorSchema,
  externalClawRegistrationSchema,
} from "./claw-adapter.js";

describe("external claw contracts", () => {
  it("parses an OpenClaw MCP registration", () => {
    const parsed = externalClawRegistrationSchema.parse({
      id: "openclaw-optimizer",
      runtime: "openclaw",
      transport: "mcp",
      endpoint: "stdio://kunpeng-mcp",
      canProduce: ["optimization_plan"],
      canConsume: ["task_prompt"],
      reliability: 0.92,
      labels: ["optimizer", "mcp"],
      metadata: {
        plugin: "kunpeng-optimizer",
      },
    });

    expect(parsed.runtime).toBe("openclaw");
    expect(parsed.transport).toBe("mcp");
    expect(parsed.metadata.plugin).toBe("kunpeng-optimizer");
  });

  it("parses a nanobot bridge descriptor", () => {
    const parsed = externalClawDescriptorSchema.parse({
      runtime: "nanobot",
      transport: "bridge-ws",
      endpoint: "ws://127.0.0.1:18820",
      labels: ["bridge", "local-only"],
      metadata: {
        auth: "token",
      },
    });

    expect(parsed.runtime).toBe("nanobot");
    expect(parsed.transport).toBe("bridge-ws");
    expect(parsed.labels).toContain("bridge");
  });
});
