/**
 * LLM API 调用器
 */

import Anthropic from '@anthropic-ai/sdk';

export interface LLMRequest {
  prompt: string;
  model: string;
}

export interface LLMResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  cost: number;
}

export class LLMClient {
  private anthropic: Anthropic;

  constructor(apiKey?: string) {
    this.anthropic = new Anthropic({
      apiKey: apiKey || process.env.ANTHROPIC_API_KEY
    });
  }

  async call(request: LLMRequest): Promise<LLMResponse> {
    const message = await this.anthropic.messages.create({
      model: request.model,
      max_tokens: 1024,
      messages: [{ role: 'user', content: request.prompt }]
    });

    const content = message.content[0].type === 'text' ? message.content[0].text : '';
    const inputTokens = message.usage.input_tokens;
    const outputTokens = message.usage.output_tokens;

    return {
      content,
      usage: { inputTokens, outputTokens },
      cost: this.calculateCost(request.model, inputTokens, outputTokens)
    };
  }

  private calculateCost(model: string, input: number, output: number): number {
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-3-haiku-20240307': { input: 0.00025, output: 0.00125 },
      'claude-3-5-sonnet-20241022': { input: 0.003, output: 0.015 }
    };
    const p = pricing[model] || pricing['claude-3-5-sonnet-20241022'];
    return (input / 1000) * p.input + (output / 1000) * p.output;
  }
}
