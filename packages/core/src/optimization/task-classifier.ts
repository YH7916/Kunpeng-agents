/**
 * 任务分类器 - 简单规则分类
 */

export interface TaskComplexity {
  score: number; // 0-1
  category: 'simple' | 'medium' | 'complex';
}

export class TaskClassifier {
  classify(prompt: string): TaskComplexity {
    const score = this.calculateScore(prompt);
    return {
      score,
      category: score < 0.3 ? 'simple' : score < 0.5 ? 'medium' : 'complex'
    };
  }

  private calculateScore(prompt: string): number {
    let score = 0;
    const text = prompt.toLowerCase();

    // 长度
    if (prompt.length > 500) score += 0.3;
    else if (prompt.length > 100) score += 0.15;

    // 关键词
    if (/implement|refactor|architecture|design/.test(text)) score += 0.5;
    if (/code|function|class/.test(text)) score += 0.2;
    if (/why|how|explain/.test(text)) score += 0.1;

    return Math.min(score, 1.0);
  }
}
