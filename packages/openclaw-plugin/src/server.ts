#!/usr/bin/env node
/**
 * Kunpeng MCP Server - OpenClaw 成本优化插件
 */

import { fileURLToPath } from "node:url";

import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CostOptimizer } from "@kunpeng/core/optimization";

import { createOptimizeModelResponse } from "./mcp-server.js";

export function createOptimizerMcpServer(optimizer = new CostOptimizer()) {
  const server = new McpServer({
    name: "kunpeng-optimizer",
    version: "0.1.0",
  });

  server.registerTool(
    "optimize_model",
    {
      description: "Optimize model selection based on task complexity",
      inputSchema: {
        prompt: z.string().min(1).describe("The task prompt"),
      },
    },
    async ({ prompt }) => {
      const response = createOptimizeModelResponse(optimizer, prompt);
      return {
        content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
      };
    },
  );

  server.registerTool(
    "get_cost_summary",
    {
      description: "Get cost optimization summary",
      inputSchema: {},
    },
    async () => {
      const summary = optimizer.getSummary();
      return {
        content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
      };
    },
  );

  return server;
}

export async function startOptimizerMcpServer(): Promise<void> {
  const transport = new StdioServerTransport();
  const server = createOptimizerMcpServer();
  await server.connect(transport);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await startOptimizerMcpServer();
}
