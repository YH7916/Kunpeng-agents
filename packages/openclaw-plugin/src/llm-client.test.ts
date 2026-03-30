import { describe, expect, it, vi } from "vitest";

import { LLMClient } from "./llm-client.js";

describe("LLMClient", () => {
  it("extracts the first text block even when tool_use blocks appear earlier", async () => {
    const client = new LLMClient("test-key");

    Object.defineProperty(client, "anthropic", {
      value: {
        messages: {
          create: vi.fn().mockResolvedValue({
            content: [
              { type: "tool_use", id: "tool-1", name: "lookup", input: {} },
              { type: "text", text: "final answer" },
            ],
            usage: {
              input_tokens: 1000,
              output_tokens: 500,
            },
          }),
        },
      },
    });

    const result = await client.call({
      prompt: "explain the change",
      model: "claude-3-5-sonnet-20241022",
    });

    expect(result.content).toBe("final answer");
    expect(result.usage).toEqual({
      inputTokens: 1000,
      outputTokens: 500,
    });
  });
});
