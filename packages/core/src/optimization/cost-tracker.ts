/**
 * 成本追踪器 - 记录和统计成本
 */

export interface CostRecord {
  timestamp: number;
  complexity: number;
  modelUsed: string;
  tokens: number;
  actualCost: number;
  baselineCost: number;
  savings: number;
}

export class CostTracker {
  private records: CostRecord[] = [];

  track(complexity: number, modelUsed: string, tokens: number, actualCost: number, baselineCost: number): void {
    this.records.push({
      timestamp: Date.now(),
      complexity,
      modelUsed,
      tokens,
      actualCost,
      baselineCost,
      savings: baselineCost - actualCost
    });
  }

  getSummary() {
    const total = this.records.reduce((sum, r) => ({
      actualCost: sum.actualCost + r.actualCost,
      baselineCost: sum.baselineCost + r.baselineCost
    }), { actualCost: 0, baselineCost: 0 });

    const savings = total.baselineCost - total.actualCost;
    return {
      totalRequests: this.records.length,
      totalCost: total.actualCost,
      totalSavings: savings,
      savingsPercent: total.baselineCost > 0 ? (savings / total.baselineCost) * 100 : 0
    };
  }
}
