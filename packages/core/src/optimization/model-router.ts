/**
 * 模型路由器 - 根据复杂度选择模型
 */

export interface ModelConfig {
  name: string;
  model: string;
  costPerToken: number;
}

export class ModelRouter {
  private models = {
    simple: { name: 'haiku', model: 'claude-3-haiku-20240307', costPerToken: 0.00025 },
    medium: { name: 'mini', model: 'gpt-4o-mini', costPerToken: 0.00015 },
    complex: { name: 'sonnet', model: 'claude-3-5-sonnet-20241022', costPerToken: 0.003 }
  };

  route(complexity: number): ModelConfig {
    if (complexity < 0.3) return this.models.simple;
    if (complexity < 0.5) return this.models.medium;
    return this.models.complex;
  }

  getBaseline(): ModelConfig {
    return this.models.complex; // Sonnet 作为 baseline
  }
}
