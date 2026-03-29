# Kunpeng 架构增强方案

## 现有架构映射到"三省六部"

### 你已经有的（保持不变）

**中书省（决策层）** - `packages/core/src/coordination/`
- ✅ `kunpeng-coordinator.ts` - 核心协调器
- ✅ `lead-election.ts` - Lead Wing 选举（相当于宰相选举）
- ✅ `mode-machine.ts` - Kun/Peng/Roost 三态

**门下省（审查层）** - `packages/core/src/coordination/`
- ✅ `gate-manager.ts` - 治理检查
- ✅ `idempotency.ts` - 幂等性保证

**尚书省（执行层）** - `packages/core/src/execution/`
- ✅ `actors.ts` - Actor 执行
- ✅ `router.ts` - 路由逻辑

## 只需新增的（最小改动）

### 1. 成本优化模块
**位置**: `packages/core/src/optimization/`
**作用**: 在执行前决定用什么模型

### 2. OpenClaw 集成
**位置**: `packages/openclaw-plugin/` (已有目录)
**作用**: 作为 MCP Server 接入 OpenClaw

### 3. 可视化增强
**位置**: `packages/core/src/observability/`
**作用**: 展示三态和 Lead Wing

## 改动最小化原则

- ❌ 不重构现有代码
- ❌ 不改变现有接口
- ✅ 只在现有基础上添加
- ✅ 保持代码简洁
