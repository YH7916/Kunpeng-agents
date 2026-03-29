# Kunpeng 完整实现计划

**目标**: 一步到位实现所有核心功能，打造完整的形态变化型多 Agent 流动系统

**日期**: 2026-03-29

---

## 实现范围

基于现有架构，补充以下核心功能：

1. Checkpoint/Resume 机制
2. Claw 幂等性协议
3. Gate 治理系统
4. 上下文压缩管理
5. 终止与超时策略
6. 可观测性系统
7. Web UI 界面

---

## 架构概览

```
packages/
├── core/
│   ├── runtime/
│   │   ├── blackboard.ts          (已有)
│   │   ├── checkpoint.ts          (新增)
│   │   └── context-manager.ts     (新增)
│   ├── coordination/
│   │   ├── kunpeng-coordinator.ts (已有)
│   │   ├── idempotency.ts         (新增)
│   │   └── termination.ts         (新增)
│   ├── governance/
│   │   ├── gate.ts                (新增)
│   │   └── gate-manager.ts        (新增)
│   └── observability/
│       ├── metrics.ts             (新增)
│       └── timeline.ts            (新增)
├── web-ui/                        (新增包)
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── api/
│   └── package.json
└── api-server/                    (新增包)
    ├── src/
    │   ├── routes/
    │   └── websocket.ts
    └── package.json
```

---

## 第一部分：Checkpoint/Resume 机制

### 目标
实现 Temporal 风格的持久化执行，支持从任意中断点恢复。

### 新增文件

**1. packages/core/src/runtime/checkpoint.ts**
```typescript
interface RunCheckpoint {
  runId: string;
  timestamp: string;
  artifacts: Artifact[];
  events: SystemEvent[];
  currentForm: 'kun' | 'peng' | 'roost';
  leadWing?: string;
  metadata: Record<string, unknown>;
}

class CheckpointManager {
  save(runId: string): RunCheckpoint;
  restore(checkpointId: string): Run;
  list(runId: string): RunCheckpoint[];
}
```

**2. packages/core/src/runtime/continue-as-new.ts**
```typescript
// 长运行任务的 Continue-As-New 模式
function continueAsNew(run: Run): Run;
```

### 修改文件
- `packages/core/src/runtime/blackboard.ts`: 添加 checkpoint 方法
- `packages/core/src/services/kunpeng-engine.ts`: 集成 checkpoint

---

## 第二部分：Claw 幂等性协议

### 目标
确保 Claw 任务可重试、可接管，防止重复执行。

### 新增文件

**1. packages/core/src/coordination/idempotency.ts**
```typescript
interface IdempotentTask {
  taskId: string;
  idempotencyKey: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  result?: unknown;
  attempts: number;
  lastAttemptAt?: string;
}

class IdempotencyManager {
  register(task: IdempotentTask): void;
  isCompleted(key: string): boolean;
  getResult(key: string): unknown;
  markCompleted(key: string, result: unknown): void;
}
```

**2. packages/core/src/coordination/retry-policy.ts**
```typescript
interface RetryPolicy {
  maxAttempts: number;
  backoffStrategy: 'exponential' | 'linear' | 'fixed';
  initialDelay: number;
  maxDelay: number;
}

class RetryManager {
  shouldRetry(task: IdempotentTask, error: Error): boolean;
  getNextDelay(attempts: number): number;
}
```

### 修改文件
- `packages/agent-client/src/client.ts`: 集成幂等性检查

---

## 第三部分：Gate 治理系统

### 目标
实现固定的治理关卡，确保关键操作需要审批。

### 新增文件

**1. packages/core/src/governance/gate.ts**
```typescript
interface Gate {
  id: string;
  type: 'approval' | 'validation' | 'security';
  artifactId: string;
  status: 'pending' | 'approved' | 'rejected';
  approver?: string;
  reason?: string;
}

class GateManager {
  createGate(artifactId: string, type: Gate['type']): Gate;
  approve(gateId: string, approver: string): void;
  reject(gateId: string, reason: string): void;
  listPendingGates(runId: string): Gate[];
}
```

**2. packages/core/src/governance/gate-rules.ts**
```typescript
// 定义哪些工件类型需要 Gate
const GATE_RULES: Record<ArtifactType, Gate['type'][]>;
```

### 修改文件
- `packages/core/src/runtime/blackboard.ts`: 集成 Gate 检查
- `packages/core/src/services/kunpeng-engine.ts`: 在关键点插入 Gate

---

## 第四部分：上下文压缩管理

### 目标
实现分层记忆，避免上下文无限膨胀。

### 新增文件

**1. packages/core/src/runtime/context-manager.ts**
```typescript
interface ContextManager {
  workingMemory: Artifact[];      // 最近 N 个工件
  summaries: Map<string, string>; // 历史摘要

  addToWorkingMemory(artifact: Artifact): void;
  compress(): void;  // 压缩旧工件为摘要
  retrieve(query: string): Artifact[];
}
```

**2. packages/core/src/runtime/summarizer.ts**
```typescript
// 工件摘要生成
function summarizeArtifacts(artifacts: Artifact[]): string;
```

### 修改文件
- `packages/core/src/coordination/kunpeng-coordinator.ts`: 集成上下文管理

---

## 第五部分：终止与超时策略

### 目标
多层终止保护，防止无限运行。

### 新增文件

**1. packages/core/src/coordination/termination.ts**
```typescript
interface TerminationPolicy {
  maxRunDuration: number;
  maxEvents: number;
  maxKunDuration: number;
  maxPengDuration: number;
  requiredGates: string[];
}

class TerminationManager {
  shouldTerminate(run: Run): boolean;
  getReason(): string;
}
```

**2. packages/core/src/coordination/heartbeat.ts**
```typescript
// Claw 心跳检测
class HeartbeatMonitor {
  register(clawId: string): void;
  ping(clawId: string): void;
  checkAlive(clawId: string): boolean;
}
```

---

## 第六部分：可观测性系统

### 目标
提供完整的系统状态可视化。

### 新增文件

**1. packages/core/src/observability/metrics.ts**
```typescript
interface ClawMetrics {
  clawId: string;
  tasksCompleted: number;
  tasksF failed: number;
  avgResponseTime: number;
  lastSeen: string;
}

class MetricsCollector {
  recordTask(clawId: string, duration: number, success: boolean): void;
  getMetrics(clawId: string): ClawMetrics;
}
```

**2. packages/core/src/observability/timeline.ts**
```typescript
// 时间线事件
interface TimelineEvent {
  timestamp: string;
  type: 'artifact' | 'phase_change' | 'gate' | 'error';
  data: unknown;
}
```

---

## 第七部分：Web UI

### 目标
提供统一的 Web 界面，支持简化模式和专家模式切换。

### 新增包结构

**packages/web-ui/**
```
src/
├── components/
│   ├── RunTimeline.tsx       # 运行时间线
│   ├── ArtifactGraph.tsx     # 工件依赖图
│   ├── PhaseIndicator.tsx    # 形态指示器
│   └── ClawDashboard.tsx     # Claw 健康仪表盘
├── pages/
│   ├── RunList.tsx           # 运行列表
│   ├── RunDetail.tsx         # 运行详情
│   └── Settings.tsx          # 设置
└── api/
    └── client.ts             # API 客户端
```

### 新增 API Server

**packages/api-server/**
```typescript
// REST API + WebSocket
routes:
  GET  /api/runs
  GET  /api/runs/:id
  POST /api/runs
  GET  /api/runs/:id/artifacts
  GET  /api/runs/:id/events
  WS   /ws/runs/:id
```

---

## 实施顺序

### 阶段 1：核心可靠性（1-2 天）
1. Checkpoint/Resume 机制
2. Claw 幂等性协议
3. 终止与超时策略

### 阶段 2：治理与上下文（1 天）
4. Gate 治理系统
5. 上下文压缩管理

### 阶段 3：可观测性（1 天）
6. Metrics 收集
7. Timeline 事件

### 阶段 4：产品化（2-3 天）
8. API Server
9. Web UI 基础框架
10. 核心组件实现

---

## 技术栈

- **Core**: TypeScript + Node.js
- **Storage**: SQLite (开发) / PostgreSQL (生产)
- **API**: Express + WebSocket
- **Frontend**: React + Vite + TailwindCSS
- **Visualization**: D3.js / Cytoscape.js (工件图)

---

## 验收标准

### 功能验收
- [ ] Run 可以从任意 checkpoint 恢复
- [ ] Claw 任务重试不会重复执行
- [ ] 关键工件必须通过 Gate 审批
- [ ] 长运行任务自动压缩上下文
- [ ] 超时任务自动终止
- [ ] Web UI 可以实时查看运行状态
- [ ] 工件依赖图可视化正确

### 性能验收
- [ ] 支持 100+ 并发 Claw
- [ ] Checkpoint 保存 < 100ms
- [ ] UI 响应 < 200ms

### 文档验收
- [ ] API 文档完整
- [ ] 快速上手教程
- [ ] 架构设计文档更新

---

## 下一步

准备开始实施，从阶段 1 开始。
