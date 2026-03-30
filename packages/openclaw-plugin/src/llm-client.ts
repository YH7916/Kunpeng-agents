/**
 * LLM API 调用器
 */

import Anthropic from "@anthropic-ai/sdk";
import type { ContentBlock, TextBlock } from "@anthropic-ai/sdk/resources/messages";

const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "claude-3-haiku-20240307": { input: 0.00025, output: 0.00125 },
  "claude-3-5-sonnet-20241022": { input: 0.003, output: 0.015 },
};

function isTextBlock(block: ContentBlock): block is TextBlock {
  return block.type === "text";
}

export function extractTextContent(blocks: ContentBlock[]): string {
  return blocks.find(isTextBlock)?.text ?? "";
}

export function calculateRequestCost(model: string, input: number, output: number): number {
  const pricing = MODEL_PRICING[model] ?? MODEL_PRICING["claude-3-5-sonnet-20241022"]!;
  return (input / 1000) * pricing.input + (output / 1000) * pricing.output;
}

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
      apiKey: apiKey || process.env.ANTHROPIC_API_KEY,
    });
  }

  async call(request: LLMRequest): Promise<LLMResponse> {
    const message = await this.anthropic.messages.create({
      model: request.model,
      max_tokens: 1024,
      messages: [{ role: "user", content: request.prompt }],
    });

    const content = extractTextContent(message.content);
    const inputTokens = message.usage.input_tokens;
    const outputTokens = message.usage.output_tokens;

    return {
      content,
      usage: { inputTokens, outputTokens },
      cost: calculateRequestCost(request.model, inputTokens, outputTokens),
    };
  }
}
