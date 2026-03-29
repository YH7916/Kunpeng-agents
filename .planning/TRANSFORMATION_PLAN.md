# 基于现有代码的转型计划

## 你已经有什么（核心资产）

### ✅ 已实现的核心功能

**1. 协调引擎** (`packages/core/src/coordination/`)
- ✅ `kunpeng-coordinator.ts` - 核心协调器
- ✅ `lead-election.ts` - Lead Wing 选举
- ✅ `mode-machine.ts` - Kun/Peng/Roost 三态
- ✅ `dependency-graph.ts` - 依赖图分析
- ✅ `gate-manager.ts` - 治理层
- ✅ `idempotency.ts` - 幂等性保证
- ✅ `heartbeat.ts` - 心跳检测
- ✅ `termination.ts` - 终止管理

**2. 执行层** (`packages/core/src/execution/`)
- ✅ `actors.ts` - Actor 执行模型
- ✅ `router.ts` - 路由逻辑

**3. 可观测性** (`packages/core/src/observability/`)
- ✅ `metrics.ts` - 指标收集
- ✅ `timeline.ts` - 时间线记录

**4. 分布式支持**
- ✅ `packages/coordination-server/` - 协调服务器
- ✅ `packages/agent-client/` - Agent 客户端

**5. OpenClaw 集成**
- ✅ `packages/openclaw-plugin/` - 插件基础

## 🎯 转型策略：复用而非重写

### 核心思路

**不是**: 从零开始写代理服务器
**而是**: 在现有架构上添加优化层

```
现有架构:
  KunpengCoordinator (协调引擎)
    ↓
  Actors (执行层)
    ↓
  LLM APIs

转型后:
  KunpengCoordinator (协调引擎)
    ↓
  CostOptimizer (新增：成本优化层) ← 这是我们要加的
    ↓
  Actors (执行层)
    ↓
  ModelRouter (新增：模型路由) ← 这是我们要加的
    ↓
  LLM APIs
```

## 📋 需要新增的模块

### 1. 成本优化层 (新增)
**位置**: `packages/core/src/optimization/`

**文件**:
- `cost-optimizer.ts` - 成本优化器
- `model-router.ts` - 模型路由
- `task-classifier.ts` - 任务分类
- `cost-tracker.ts` - 成本追踪

**作用**: 在 Actor 执行前，决定用哪个模型

### 2. 代理服务器 (新增)
**位置**: `packages/proxy-server/`

**文件**:
- `server.ts` - HTTP 代理服务器
- `interceptor.ts` - 请求拦截
- `forwarder.ts` - 请求转发

**作用**: 拦截 OpenClaw 的 LLM 请求

### 3. CLI 工具增强 (扩展现有)
**位置**: `apps/kunpeng-cli/`

**新增命令**:
- `kunpeng optimize start` - 启动优化器
- `kunpeng optimize status` - 查看状态
- `kunpeng optimize report` - 成本报告

## 🔄 集成方案

### 方案 A: 作为 Coordinator 的插件（推荐）

**优势**:
- 复用现有的协调逻辑
- 不破坏现有架构
- 可以独立开关

**实现**:
```typescript
// packages/core/src/coordination/kunpeng-coordinator.ts
export class KunpengCoordinator {
  private costOptimizer?: CostOptimizer; // 新增

  constructor(options?: { enableCostOptimization?: boolean }) {
    if (options?.enableCostOptimization) {
      this.costOptimizer = new CostOptimizer();
    }
  }

  // 在 tick 中集成成本优化
  tick(pressure: PressureSignals): CoordinationBroadcast {
    // 现有逻辑...

    // 新增：成本优化决策
    if (this.costOptimizer) {
      const optimizedPlan = this.costOptimizer.optimize(broadcast);
      return optimizedPlan;
    }

    return broadcast;
  }
}
```

### 方案 B: 作为独立的代理层

**优势**:
- 可以支持非 Kunpeng 的工具
- 更通用

**实现**:
```typescript
// packages/proxy-server/src/server.ts
import { KunpengCoordinator } from '@kunpeng/core';

export class ProxyServer {
  private coordinator = new KunpengCoordinator({
    enableCostOptimization: true
  });

  async handleRequest(req: LLMRequest) {
    // 1. 拦截请求
    // 2. 通过 Coordinator 决策
    // 3. 路由到合适的模型
    // 4. 返回结果
  }
}
```

## 📅 实施计划（基于现有代码）

### Week 1: 成本优化层

**Day 1-2**: 创建基础结构
```bash
mkdir -p packages/core/src/optimization
touch packages/core/src/optimization/{cost-optimizer,model-router,task-classifier,cost-tracker}.ts
```

**Day 3-4**: 实现核心逻辑
- 任务分类器（简单规则）
- 模型路由器
- 成本追踪器

**Day 5-7**: 集成到 Coordinator
- 修改 `kunpeng-coordinator.ts`
- 添加测试
- 验证功能

### Week 2: 代理服务器

**Day 8-10**: 创建代理服务器
```bash
mkdir -p packages/proxy-server/src
```

**Day 11-12**: 集成 Coordinator
- 代理服务器调用 Coordinator
- 测试完整流程

**Day 13-14**: CLI 工具和文档
- 添加新命令
- 写 README
- 录 Demo

### Week 3: 发布和推广

**Day 15-21**: 社区发布
- 发布到 GitHub
- 发帖推广
- 回复反馈

## 🎨 Demo 展示（利用现有功能）

### 展示点 1: Kun/Peng/Roost 三态
```
用户任务到来
  ↓
Kun 态：Scout 用 Haiku 搜集信息（便宜）
  ↓
Peng 态：Composer 用 Sonnet 生成内容（贵但好）
  ↓
Roost 态：Critic 用 Mini 审查（便宜）
  ↓
成本对比：$1.50 → $0.45 (70% 节省)
```

### 展示点 2: Lead Wing 动态选举
```
简单任务：无需 Lead Wing，直接用 Haiku
复杂任务：选举 Lead Wing，协调多个 Agent
```

### 展示点 3: 实时可视化
```
利用现有的 metrics 和 timeline
展示：
- 当前状态（Kun/Peng/Roost）
- Lead Wing 是谁
- 成本节省
- 任务进度
```

## 💡 核心优势（基于现有代码）

**vs 从零开始**:
- ✅ 已有完整的协调引擎
- ✅ 已有 Lead Wing 选举
- ✅ 已有三态模型
- ✅ 已有可观测性
- ✅ 只需添加成本优化层

**vs 简单的路由**:
- ✅ 不只是路由，是智能协调
- ✅ 有理论基础（Kun/Peng/Roost）
- ✅ 可解释（为什么这么做）

## 📊 时间对比

**从零开始**: 12-18 周
**基于现有代码**: 3-4 周

| 功能 | 从零开始 | 基于现有 |
|------|---------|---------|
| 协调引擎 | 4 周 | ✅ 已有 |
| Lead 选举 | 2 周 | ✅ 已有 |
| 三态模型 | 2 周 | ✅ 已有 |
| 可观测性 | 1 周 | ✅ 已有 |
| 成本优化 | 2 周 | 1 周 |
| 代理服务器 | 2 周 | 1 周 |
| 文档和发布 | 1 周 | 1 周 |
| **总计** | **14 周** | **3 周** |

## 🚀 下一步

要我帮你：
1. 创建 `packages/core/src/optimization/` 模块？
2. 修改 `kunpeng-coordinator.ts` 集成成本优化？
3. 创建 `packages/proxy-server/`？

从哪个开始？
