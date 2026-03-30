import { describe, expect, it } from "vitest";

import { KunpengMCPServer } from "./mcp-server.js";

describe("KunpengMCPServer", () => {
  it("omits originalModel metadata when callers do not provide one", async () => {
    const server = new KunpengMCPServer();

    const response = await server.handleRequest({
      method: "tools/call",
      params: {
        prompt: "fix typo",
      },
    });

    expect(response.model).toBe("claude-3-haiku-20240307");
    expect(response.metadata).not.toHaveProperty("originalModel");
  });
});
