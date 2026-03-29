#!/usr/bin/env node
/**
 * 成本对比 Demo - 对比优化前后的实际成本
 */

import { CostOptimizer } from '@kunpeng/core/optimization';
import { LLMClient } from './llm-client.js';

const prompt = process.argv[2] || 'Explain what a binary search tree is in one sentence.';

console.log('Prompt:', prompt);
console.log('---');

const optimizer = new CostOptimizer();
const client = new LLMClient();

// 1. 优化推荐
const tokens = Math.ceil(prompt.length / 4);
const recommendation = optimizer.optimize(prompt, tokens);

console.log('Recommended Model:', recommendation.model);
console.log('Estimated Savings:', recommendation.estimatedSavings.toFixed(1) + '%');
console.log('---');

// 2. 实际调用
console.log('Calling API...');

const baseline = 'claude-3-5-sonnet-20241022';

try {
  const [optimizedResult, baselineResult] = await Promise.all([
    client.call({ prompt, model: recommendation.model }),
    client.call({ prompt, model: baseline })
  ]);

  console.log('\nOptimized (' + recommendation.model + '):');
  console.log('Cost: $' + optimizedResult.cost.toFixed(6));
  console.log('Tokens:', optimizedResult.usage.inputTokens + optimizedResult.usage.outputTokens);

  console.log('\nBaseline (' + baseline + '):');
  console.log('Cost: $' + baselineResult.cost.toFixed(6));
  console.log('Tokens:', baselineResult.usage.inputTokens + baselineResult.usage.outputTokens);

  const actualSavings = ((baselineResult.cost - optimizedResult.cost) / baselineResult.cost) * 100;
  console.log('\nActual Savings:', actualSavings.toFixed(1) + '%');
} catch (error) {
  console.error('Error:', error instanceof Error ? error.message : error);
}
