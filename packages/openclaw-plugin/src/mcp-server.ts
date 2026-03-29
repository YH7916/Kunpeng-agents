/**
 * MCP Server for OpenClaw integration
 */

import { CostOptimizer } from '@kunpeng/core/optimization';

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

export class KunpengMCPServer {
  private optimizer = new CostOptimizer();

  async handleRequest(request: MCPRequest): Promise<MCPResponse> {
    const { prompt, model } = request.params;

    // Estimate tokens (rough: 1 token ≈ 4 chars)
    const estimatedTokens = Math.ceil(prompt.length / 4);

    // Optimize
    const result = this.optimizer.optimize(prompt, estimatedTokens);

    return {
      model: result.model,
      metadata: {
        originalModel: model,
        estimatedSavings: result.estimatedSavings
      }
    };
  }

  getSummary() {
    return this.optimizer.getSummary();
  }
}
