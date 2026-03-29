/**
 * 成本优化器测试
 */

import { describe, it, expect } from 'vitest';
import { CostOptimizer } from './cost-optimizer.js';

describe('CostOptimizer', () => {
  it('should optimize simple task', () => {
    const optimizer = new CostOptimizer();
    const result = optimizer.optimize('fix typo', 100);

    expect(result.model).toContain('haiku');
    expect(result.estimatedSavings).toBeGreaterThan(0);
  });

  it('should optimize complex task', () => {
    const optimizer = new CostOptimizer();
    const result = optimizer.optimize('implement a complex architecture design with multiple components', 100);

    expect(result.model).toContain('sonnet');
  });

  it('should track summary', () => {
    const optimizer = new CostOptimizer();
    optimizer.optimize('simple task', 100);
    optimizer.optimize('complex task', 100);

    const summary = optimizer.getSummary();
    expect(summary.totalRequests).toBe(2);
  });
});
