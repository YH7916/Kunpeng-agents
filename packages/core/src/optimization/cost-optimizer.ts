/**
 * 成本优化器 - 整合分类、路由、追踪
 */

import { TaskClassifier } from './task-classifier.js';
import { ModelRouter } from './model-router.js';
import { CostTracker } from './cost-tracker.js';

export interface OptimizationResult {
  model: string;
  estimatedSavings: number;
}

export class CostOptimizer {
  private classifier = new TaskClassifier();
  private router = new ModelRouter();
  private tracker = new CostTracker();

  optimize(prompt: string, tokens: number): OptimizationResult {
    // 1. 分类
    const { score } = this.classifier.classify(prompt);

    // 2. 路由
    const selected = this.router.route(score);
    const baseline = this.router.getBaseline();

    // 3. 追踪
    const actualCost = tokens * selected.costPerToken;
    const baselineCost = tokens * baseline.costPerToken;
    this.tracker.track(score, selected.name, tokens, actualCost, baselineCost);

    return {
      model: selected.model,
      estimatedSavings: ((baselineCost - actualCost) / baselineCost) * 100
    };
  }

  getSummary() {
    return this.tracker.getSummary();
  }
}
