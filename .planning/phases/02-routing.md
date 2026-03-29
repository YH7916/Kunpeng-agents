# Phase 2: 智能路由 (Week 3-4)

## 目标
实现任务分类和模型路由，开始实现成本节省

## 成功标准
- [ ] 能够自动分类任务复杂度
- [ ] 根据复杂度路由到不同模型
- [ ] 实时追踪成本节省
- [ ] 成本节省达到 40%+
- [ ] 质量不明显下降

## 技术任务

### 2.1 任务分类器
**时间**: 2-3 天

分类维度：
- 代码复杂度（简单修改 vs 架构设计）
- 上下文长度
- 是否需要推理
- 是否需要创造性

分类结果：
- Simple (0.0 - 0.3): 简单任务
- Medium (0.3 - 0.7): 中等任务
- Complex (0.7 - 1.0): 复杂任务

实现方式：
1. 基于规则的分类（Phase 2）
2. 基于 ML 的分类（Phase 3+）

关键文件：
- `src/router/classifier.ts`
- `src/router/rules.ts`

### 2.2 模型路由引擎
**时间**: 2 天

路由策略：
```typescript
Simple → claude-haiku (便宜快速)
Medium → gpt-4o-mini (平衡)
Complex → claude-sonnet (质量优先)
```

支持的模型：
- Claude: haiku, sonnet, opus
- OpenAI: gpt-4o-mini, gpt-4o, o1
- Gemini: flash, pro

关键文件：
- `src/router/engine.ts`
- `src/router/models.ts`

### 2.3 成本追踪系统
**时间**: 2 天

追踪指标：
- 每个请求的 Token 消耗
- 每个模型的成本
- 总成本
- 节省的成本（vs 全用 Sonnet）
- 节省比例

数据结构：
```typescript
interface CostRecord {
  id: string
  timestamp: number
  taskType: string
  complexity: number
  modelUsed: string
  inputTokens: number
  outputTokens: number
  actualCost: number
  baselineCost: number  // 如果用 Sonnet
  savings: number
}
```

关键文件：
- `src/tracker/cost-tracker.ts`
- `src/tracker/calculator.ts`

### 2.4 成本报告生成
**时间**: 1-2 天

报告类型：
1. 实时报告（每次请求后）
2. 日报告
3. 周报告
4. 月报告

报告内容：
- 总请求数
- 总成本
- 节省金额和比例
- 模型使用分布
- 任务类型分布
- 趋势图表

关键文件：
- `src/tracker/reporter.ts`
- `src/tracker/analytics.ts`

### 2.5 配置系统
**时间**: 1 天

配置项：
```json
{
  "routing": {
    "simple": "claude-haiku",
    "medium": "gpt-4o-mini",
    "complex": "claude-sonnet"
  },
  "thresholds": {
    "simple": 0.3,
    "complex": 0.7
  },
  "fallback": {
    "enabled": true,
    "model": "claude-sonnet"
  }
}
```

关键文件：
- `src/config/manager.ts`
- `src/config/schema.ts`

## 测试计划

### 单元测试
- 任务分类准确性
- 模型路由逻辑
- 成本计算准确性

### 集成测试
- 完整的分类-路由-追踪流程
- 配置加载和应用
- 报告生成

### A/B 测试
对比两种模式：
1. Baseline: 全部使用 claude-sonnet
2. Optimized: 使用智能路由

测试任务：
- 简单代码修改（10 个）
- 中等功能开发（10 个）
- 复杂架构设计（10 个）

评估指标：
- 成本对比
- 质量对比（人工评分）
- 速度对比

## 文档

### 用户文档
- 路由策略说明
- 配置指南
- 成本报告解读

### 开发文档
- 分类算法说明
- 路由引擎设计
- 成本计算公式

## 依赖项

### 新增依赖
- `tiktoken` - Token 计数
- `chart.js` - 图表生成（报告）
- `date-fns` - 日期处理

## 风险和缓解

### 风险 1: 分类不准确
**缓解**:
- 保守的分类策略（宁可用贵模型）
- 提供手动覆盖选项
- 收集反馈持续优化

### 风险 2: 质量下降
**缓解**:
- 设置质量监控
- 自动降级到更好的模型
- 用户可以禁用路由

### 风险 3: 成本节省不明显
**缓解**:
- 调整分类阈值
- 优化模型选择
- 增加更便宜的模型选项

## 交付检查清单

- [ ] 分类器测试通过
- [ ] 路由引擎正常工作
- [ ] 成本追踪准确
- [ ] 报告生成正确
- [ ] 配置系统可用
- [ ] A/B 测试完成
- [ ] 成本节省达标（40%+）
