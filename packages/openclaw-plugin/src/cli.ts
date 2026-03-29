#!/usr/bin/env node
/**
 * Kunpeng Cost Optimizer CLI
 */

import { CostOptimizer } from '@kunpeng/core/optimization';

const optimizer = new CostOptimizer();

const prompt = process.argv[2] || 'fix typo in README';
const tokens = Math.ceil(prompt.length / 4);

const result = optimizer.optimize(prompt, tokens);

console.log('Prompt:', prompt);
console.log('Recommended Model:', result.model);
console.log('Estimated Savings:', result.estimatedSavings.toFixed(1) + '%');
console.log('\nSummary:', optimizer.getSummary());
