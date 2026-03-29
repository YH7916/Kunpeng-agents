#!/usr/bin/env node
/**
 * Kunpeng MCP Server - OpenClaw 成本优化插件
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CostOptimizer } from '@kunpeng/core/optimization';

const optimizer = new CostOptimizer();

const server = new Server(
  {
    name: 'kunpeng-optimizer',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler('tools/list', async () => ({
  tools: [
    {
      name: 'optimize_model',
      description: 'Optimize model selection based on task complexity',
      inputSchema: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'The task prompt' }
        },
        required: ['prompt']
      }
    },
    {
      name: 'get_cost_summary',
      description: 'Get cost optimization summary',
      inputSchema: { type: 'object', properties: {} }
    }
  ]
}));

server.setRequestHandler('tools/call', async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'optimize_model') {
    const { prompt } = args as { prompt: string };
    const tokens = Math.ceil(prompt.length / 4);
    const result = optimizer.optimize(prompt, tokens);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
    };
  }

  if (name === 'get_cost_summary') {
    const summary = optimizer.getSummary();
    return {
      content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }]
    };
  }

  throw new Error(`Unknown tool: ${name}`);
});

const transport = new StdioServerTransport();
await server.connect(transport);
