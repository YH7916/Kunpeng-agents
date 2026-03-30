# Kunpeng OpenClaw Plugin 使用指南

## 功能说明

Kunpeng Optimizer 是一个 OpenClaw 成本优化插件，通过智能任务分类自动选择最优模型，降低 60-80% Token 成本。

## 核心组件

### 1. 任务分类器 (Task Classifier)
- 分析任务复杂度（0-1 分数）
- 分类：simple (< 0.3), medium (< 0.5), complex (≥ 0.5)
- 基于长度和关键词规则

### 2. 模型路由器 (Model Router)
- Simple → Haiku ($0.00025/1K tokens)
- Medium → GPT-4o-mini ($0.00015/1K tokens)
- Complex → Sonnet ($0.003/1K tokens)

### 3. 成本追踪器 (Cost Tracker)
- 记录每次请求的成本
- 统计总节省金额和百分比

## 使用方式

### 方式 1: CLI 工具

```bash
# 测试任务分类
node --import tsx packages/openclaw-plugin/src/cli.ts "fix typo"
# Output: Recommended Model: claude-3-haiku-20240307, Estimated Savings: 91.7%

node --import tsx packages/openclaw-plugin/src/cli.ts "implement distributed system"
# Output: Recommended Model: claude-3-5-sonnet-20241022, Estimated Savings: 0.0%
```

### 方式 2: MCP Server (OpenClaw 集成)

1. 在 OpenClaw 的 `mcp.json` 添加配置：

```json
{
  "mcpServers": {
    "kunpeng-optimizer": {
      "command": "node",
      "args": ["--import", "tsx", "/path/to/packages/openclaw-plugin/src/server.ts"]
    }
  }
}
```

2. 重启 OpenClaw，插件会自动加载

3. 使用工具：
   - `optimize_model`: 获取模型推荐
   - `get_cost_summary`: 查看成本统计

## 测试

```bash
# 运行所有测试
cd packages/core && pnpm test

# 只测试优化器
cd packages/core && pnpm test src/optimization/cost-optimizer.test.ts
```

## 代码示例

```typescript
import { CostOptimizer } from '@kunpeng/core/optimization';

const optimizer = new CostOptimizer();
const result = optimizer.optimize('fix typo', 100);

console.log(result.model); // claude-3-haiku-20240307
console.log(result.estimatedSavings); // 91.7

const summary = optimizer.getSummary();
console.log(summary.totalSavings); // 累计节省金额
```
