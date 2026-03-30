/**
 * MCP Server for OpenClaw integration
 */

import { CostOptimizer } from "@kunpeng/core/optimization";

interface MCPRequest {
  method: string;
  params: {
    prompt: string;
    model?: string;
  };
}

interface MCPResponse {
  model: string;
  metadata: {
    originalModel?: string;
    estimatedSavings: number;
  };
}

export function createOptimizeModelResponse(
  optimizer: CostOptimizer,
  prompt: string,
  model?: string,
): MCPResponse {
  const estimatedTokens = Math.ceil(prompt.length / 4);
  const result = optimizer.optimize(prompt, estimatedTokens);

  return {
    model: result.model,
    metadata: {
      ...(model ? { originalModel: model } : {}),
      estimatedSavings: result.estimatedSavings,
    },
  };
}

export class KunpengMCPServer {
  private optimizer = new CostOptimizer();

  async handleRequest(request: MCPRequest): Promise<MCPResponse> {
    const { prompt, model } = request.params;

    return createOptimizeModelResponse(this.optimizer, prompt, model);
  }

  getSummary() {
    return this.optimizer.getSummary();
  }
}
