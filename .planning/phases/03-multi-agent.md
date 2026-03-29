# Phase 3: 多 Agent 协调 (Week 5-6)

## 目标
实现多 Agent 协作，提升复杂任务的完成质量

## 成功标准
- [ ] 三个专业化 Agent 正常工作
- [ ] Kun/Peng/Roost 三态切换正确
- [ ] 复杂任务质量提升 20%+
- [ ] 成本节省保持在 60%+

## 技术任务

### 3.1 Agent 基础架构
**时间**: 2 天

三个核心 Agent：
1. **Scout Agent**: 信息搜集和上下文分析
2. **Composer Agent**: 内容生成和代码编写
3. **Critic Agent**: 质量检查和改进建议

Agent 接口：
```typescript
interface Agent {
  name: string
  role: string
  model: string
  skills: string[]
  execute(task: Task): Promise<Result>
}
```

关键文件：
- `src/agents/base.ts`
- `src/agents/scout.ts`
- `src/agents/composer.ts`
- `src/agents/critic.ts`

### 3.2 协调引擎（复用 Kunpeng 核心）
**时间**: 3 天

三态模型：
- **Kun 态**: 分散探索，Scout 主导
- **Peng 态**: 收敛生成，Composer 主导
- **Roost 态**: 归档总结，Critic 主导

状态切换条件：
```typescript
Kun → Peng: 当任务复杂度 > 0.7
Peng → Roost: 当生成完成
Roost → Kun: 当新任务到来
```

关键文件：
- `src/coordination/engine.ts`
- `src/coordination/state-machine.ts`
- `src/coordination/lead-election.ts`

### 3.3 Agent 通信机制
**时间**: 2 天

通信方式：
- 基于黑板架构
- Agent 读写共享工件
- 事件驱动的协调

工件类型：
```typescript
interface Artifact {
  id: string
  type: 'context' | 'draft' | 'critique' | 'final'
  content: string
  producer: string
  consumers: string[]
  status: 'pending' | 'ready' | 'consumed'
}
```

关键文件：
- `src/coordination/blackboard.ts`
- `src/coordination/artifacts.ts`

### 3.4 工作流编排
**时间**: 2 天

标准工作流：
```
用户请求
  ↓
Scout 分析上下文 (Kun 态)
  ↓
Composer 生成内容 (Peng 态)
  ↓
Critic 审查质量 (Roost 态)
  ↓
返回结果
```

关键文件：
- `src/coordination/workflow.ts`
- `src/coordination/orchestrator.ts`

## 测试计划

### 单元测试
- 每个 Agent 的独立功能
- 状态机切换逻辑
- 工件读写操作

### 集成测试
- 完整的多 Agent 协作流程
- 状态切换的正确性
- 工件传递的完整性

### 质量测试
对比单 Agent vs 多 Agent：
- 代码质量
- 错误率
- 完成度

## 交付检查清单

- [ ] 三个 Agent 实现完成
- [ ] 协调引擎正常工作
- [ ] 状态切换正确
- [ ] 工作流编排完整
- [ ] 质量测试通过
