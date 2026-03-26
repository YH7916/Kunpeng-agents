# Kunpeng Implementation Plan

Version: v1.0-draft  
Status: Proposed  
Depends on: [ARCHITECTURE.md](./ARCHITECTURE.md)

## 1. 目标

本文档用于把 `Kunpeng` 从概念和架构，收束为一套可执行的代码结构和开发计划。

本文档回答 5 个问题：

- 仓库应该如何组织
- 核心模块应该如何分层
- 第一版先做哪些能力
- 每一阶段的交付物和验收标准是什么
- 如何避免项目做成“概念图驱动”的空壳

## 2. 开发总原则

`Kunpeng` 的第一版目标不是做“最强的多 Agent 系统”，而是做一个：

- OpenClaw-native
- artifact-first
- 可视化
- 可回放
- 有真实外界动作
- 能解释“领翼为何出现”的系统

因此开发上必须坚持 6 条原则：

- 不重造 OpenClaw Runtime
- 不先做通用框架，先做一条窄 workflow
- 不先做大而全角色，先做 5 个固定角色
- 不先做复杂 UI，先做真实状态驱动 UI
- 不让“领翼”只停留在视觉层，它必须影响任务路由
- 不追求第一版全自动生成完整 MVP，先把 `idea -> launch_pack -> browser-assisted publish` 打通

## 3. 技术路线

## 3.1 总体选择

推荐使用 TypeScript Monorepo。

原因：

- 更适合对接 OpenClaw 插件体系
- 插件、Dashboard、Shared Types 可以统一语言
- 前后端共享 schema 和事件类型更自然
- 更适合做可视化和实时状态同步

## 3.2 建议栈

- Package Manager: `pnpm`
- Monorepo: `pnpm workspaces`
- Build Tool: `tsup` 或 `tsx` + `tsc`
- Dashboard: `Next.js` 或 `Vite + React`
- Styling: `Tailwind CSS`
- Schema: `zod`
- State Machine: `xstate` 或轻量自研 mode reducer
- Database: `SQLite` first
- ORM: `Drizzle ORM`
- Realtime: WebSocket 或 Server-Sent Events
- Browser Automation: `Playwright`
- Tests: `Vitest`

## 3.3 为什么 v1 选 SQLite

选择 SQLite 而不是 Postgres 的原因：

- 本地启动快
- 演示友好
- 更适合单机和插件场景
- 足以支撑 run、event、artifact、snapshot 存储

未来如果需要多人协作或云部署，再切 Postgres。

## 4. Monorepo 代码结构

建议仓库结构如下：

```text
kunpeng/
  apps/
    dashboard/
      src/
        app/
        components/
        features/
        lib/
        styles/
    simulator/
      src/
        mock/
        scripts/
  packages/
    core/
      src/
        domain/
        engines/
        runtime/
        gates/
        modes/
        scoring/
        replay/
        storage/
        services/
        index.ts
    openclaw-plugin/
      src/
        plugin/
        routes/
        hooks/
        tools/
        adapters/
        bootstrap/
        index.ts
    shared/
      src/
        schemas/
        events/
        contracts/
        ui-models/
        constants/
        index.ts
    playwright-adapter/
      src/
        browser/
        actions/
        scenarios/
        index.ts
  docs/
    ARCHITECTURE.md
    IMPLEMENTATION_PLAN.md
  examples/
    launch-idea-samples/
  scripts/
    dev/
    release/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
```

## 5. 模块职责

## 5.1 `packages/shared`

职责：

- 统一 schema
- 统一事件定义
- 统一常量和枚举
- 提供前后端共享类型

这里必须最先稳定，因为：

- 它是黑板与可视化之间的合同层
- 它决定后续模块解耦程度

建议子模块：

- `schemas/artifact.ts`
- `schemas/run.ts`
- `schemas/agent.ts`
- `schemas/mode.ts`
- `schemas/leadership.ts`
- `events/system-events.ts`
- `contracts/plugin-api.ts`
- `ui-models/replay.ts`

## 5.2 `packages/core`

职责：

- 实现系统核心逻辑
- 不依赖 OpenClaw UI
- 不依赖具体浏览器工具
- 可以被 Plugin、Simulator、Tests 复用

### `core/domain`

定义核心领域模型：

- `Artifact`
- `Event`
- `Run`
- `FlockAgent`
- `LeadWing`
- `GateResult`
- `ModeState`

### `core/engines`

放核心引擎：

- `artifact-engine`
- `dependency-engine`
- `lead-election-engine`
- `mode-transition-engine`
- `routing-engine`

### `core/runtime`

负责 Actor Runtime：

- actor 注册
- event dispatch
- job queue
- retry / timeout / cancel

### `core/gates`

负责固定治理：

- `judge-gate`
- `gatekeeper-gate`
- `policy-rules`

### `core/modes`

负责鲲/鹏/归巢模式定义与切换。

### `core/scoring`

负责“领翼”评分：

- dependency centrality
- cross-domain degree
- external IO weight
- rework pressure
- reliability score
- churn penalty

### `core/replay`

负责：

- run timeline
- event folding
- snapshot generation
- replay payload

### `core/storage`

负责：

- repository 层
- event log
- artifact store
- run snapshots

### `core/services`

负责组合 use cases：

- `startRun`
- `promoteLeadWingIfNeeded`
- `demoteLeadWingIfNeeded`
- `advanceWorkflow`
- `finalizeRun`

## 5.3 `packages/openclaw-plugin`

职责：

- 把 `core` 接到 OpenClaw
- 暴露插件需要的 route / hook / tool / service
- 将 OpenClaw 的事件映射为 Kunpeng 事件

建议子模块：

- `plugin/register.ts`
- `routes/runs.ts`
- `routes/replay.ts`
- `routes/approve.ts`
- `hooks/on-input.ts`
- `hooks/on-action-finished.ts`
- `tools/start-kunpeng-run.ts`
- `tools/approve-gate.ts`
- `adapters/openclaw-session-adapter.ts`
- `adapters/openclaw-tool-adapter.ts`

## 5.4 `packages/playwright-adapter`

职责：

- 承接浏览器相关对外动作
- 让 browser-assisted publish 独立于 OpenClaw Runtime

建议子模块：

- `actions/open-x-compose.ts`
- `actions/open-reddit-submit.ts`
- `actions/fill-product-hunt-draft.ts`
- `scenarios/launch-pack-publish.ts`

## 5.5 `apps/dashboard`

职责：

- 可视化 run
- 展示模式切换
- 展示领翼升级降级
- 展示工件流
- 提供人工审批入口
- 提供 replay

建议页面：

- `/`
  系统总览
- `/runs/:id`
  单次 run 看板
- `/replay/:id`
  回放视图
- `/artifacts/:id`
  工件详情
- `/settings`
  规则配置与实验开关

建议功能模块：

- `features/flock-board`
- `features/mode-banner`
- `features/lead-wing-panel`
- `features/artifact-stream`
- `features/approval-panel`
- `features/replay-player`
- `features/heatmap`

## 5.6 `apps/simulator`

职责：

- 在没有 OpenClaw 的情况下快速验证系统逻辑
- 用 mock agents 跑本地仿真
- 为截图、回放、演示数据生成提供帮助

这个模块很重要，因为：

- 你不能每次验证都依赖 OpenClaw
- 领翼逻辑和模式切换需要大量本地实验

## 6. 数据模型与存储建议

v1 最少需要以下表。

### `runs`

字段建议：

- `id`
- `status`
- `mode`
- `active_lead_wing`
- `input_summary`
- `created_at`
- `updated_at`

### `artifacts`

字段建议：

- `id`
- `run_id`
- `type`
- `status`
- `payload_json`
- `producer_agent`
- `version`
- `created_at`
- `updated_at`

### `artifact_edges`

字段建议：

- `id`
- `run_id`
- `from_artifact_id`
- `to_artifact_id`
- `edge_type`

### `events`

字段建议：

- `id`
- `run_id`
- `type`
- `actor`
- `payload_json`
- `created_at`

### `leadership_transitions`

字段建议：

- `id`
- `run_id`
- `agent_id`
- `action`
- `score_json`
- `reason`
- `created_at`

### `gate_results`

字段建议：

- `id`
- `run_id`
- `gate_name`
- `artifact_id`
- `result`
- `reason`
- `created_at`

### `snapshots`

字段建议：

- `id`
- `run_id`
- `snapshot_type`
- `payload_json`
- `created_at`

## 7. 关键接口设计

v1 必须先定这些接口，不然后面会反复返工。

### `LeadElectionEngine`

职责：

- 读取当前 run 状态
- 计算候选者得分
- 决定是否晋升或降级

核心接口建议：

- `evaluate(runId): LeadEvaluationResult`
- `promote(runId, agentId): void`
- `demote(runId, agentId): void`

### `ModeTransitionEngine`

职责：

- 决定系统是否在 `Kun / Peng / Roost` 间切换

核心接口建议：

- `nextMode(runState): ModeTransitionResult`

### `ArtifactEngine`

职责：

- 创建与更新工件
- 管理工件状态
- 维护依赖关系

核心接口建议：

- `createArtifact(input): Artifact`
- `updateArtifact(id, patch): Artifact`
- `linkArtifacts(parentId, childId, edgeType): void`

### `RoutingEngine`

职责：

- 根据当前模式、领翼状态和 gate 结果决定谁先做什么

核心接口建议：

- `planNextActions(runState): PlannedAction[]`

### `ReplayService`

职责：

- 把原始事件折叠成可供前端消费的时间线和快照

核心接口建议：

- `buildReplay(runId): ReplayPayload`

## 8. 第一版工作流

v1 只做一条工作流：

`idea -> brief -> spec -> critique -> launch_pack -> publish_action -> browser-assisted publish -> run_summary`

角色参与关系：

- `Scout`
  补足上下文
- `Composer`
  产出 brief/spec/launch pack
- `Critic`
  做质检与打回
- `Envoy`
  执行浏览器动作
- `Archivist`
  生成 summary 和 replay

为什么只做这条：

- 能最快体现“群飞 -> 成阵 -> 对外动作 -> 归巢”
- 能最快让 UI 和 replay 看起来完整
- 能把 OpenClaw + Playwright 的价值利用起来

## 9. 详细开发计划

建议按 7 个阶段推进。

## 阶段 0：项目初始化

目标：

- 建立 monorepo
- 定下 shared schema
- 跑通 dashboard 和 plugin 的最小开发环境

任务：

- 初始化 `pnpm workspace`
- 配置 TypeScript 基础设施
- 创建 `packages/shared`
- 创建 `packages/core`
- 创建 `packages/openclaw-plugin`
- 创建 `apps/dashboard`
- 创建 `apps/simulator`
- 建立 lint、format、test 基础脚本

交付物：

- Monorepo 可运行
- Dashboard 可启动
- Plugin 包可构建
- Shared schema 可被多包引用

验收标准：

- 本地一条命令能启动 dashboard
- plugin 和 core 都能独立编译
- CI 能跑 lint 和 tests

## 阶段 1：黑板与事件底座

目标：

- 先让系统有“事实层”和“时间线”

任务：

- 实现 artifact schema
- 实现 event schema
- 实现 SQLite schema
- 实现 Artifact Repository
- 实现 Event Log
- 实现 Run Repository
- 实现快照基础能力

交付物：

- 能创建 run
- 能写入 artifact
- 能记录 event
- 能查询 run timeline

验收标准：

- 本地脚本能创建一个完整 run
- dashboard 能显示 run 和 artifact 列表

## 阶段 2：Actor Runtime 与固定角色

目标：

- 让 5 个角色真正“活起来”

任务：

- 实现 actor 注册与 dispatch
- 实现 `Scout`
- 实现 `Composer`
- 实现 `Critic`
- 实现 `Envoy`
- 实现 `Archivist`
- 实现 retry / timeout / cancel

交付物：

- mock 数据下可跑通一条简化流程

验收标准：

- 从 `idea` 出发能自动生成 `brief` 和 `spec`
- `Critic` 可打回
- `Archivist` 能记录时间线

## 阶段 3：鲲态 / 鹏态 / 归巢

目标：

- 把系统从“线性流水线”升级为“组织形态系统”

任务：

- 实现 mode state
- 实现 mode transition engine
- 定义进入 `Peng` 的阈值
- 定义进入 `Roost` 的条件
- dashboard 显示当前模式

交付物：

- 模式切换逻辑
- 模式切换事件
- 前端模式展示

验收标准：

- 不同输入条件下能观察到 `Kun -> Peng -> Roost`
- 模式切换有可见理由

## 阶段 4：领翼机制

目标：

- 证明这个项目不只是“漂亮换皮”

任务：

- 实现 lead score 计算
- 实现 dependency centrality
- 实现 cross-domain degree
- 实现 external IO weight
- 实现 rework pressure
- 实现 reliability score
- 实现 churn penalty
- 实现升级、降级、冷却
- 把领翼变化接入 RoutingEngine

交付物：

- 领翼晋升与退场
- 领翼切换原因
- 领翼影响任务优先级和工件摘要

验收标准：

- 领翼变化会改变系统调度行为
- dashboard 可解释“为什么是它成为领翼”
- replay 可看到领翼历史

## 阶段 5：治理层与规则

目标：

- 防止系统变成“热闹但不可信”

任务：

- 实现 `Judge`
- 实现 `Gatekeeper`
- 定义 v1 policy rules
- gate 失败后触发返工
- dashboard 展示 gate 状态

交付物：

- 固定治理路径
- 审核结果记录

验收标准：

- 领翼无法绕过 gate
- gate 失败后系统能回退或等待审批

## 阶段 6：OpenClaw 集成与浏览器动作

目标：

- 接上真实世界

任务：

- 实现 OpenClaw plugin 注册
- 增加 route / hook / tool / service
- 实现 Playwright adapter
- 实现至少一个真实发布场景
- 增加人工审批入口

交付物：

- OpenClaw 内可启动 run
- dashboard 可观察 run
- Playwright 可预填发布页面

验收标准：

- 从 OpenClaw 触发一轮 run
- 完成浏览器辅助发布动作
- 生成可回放记录

## 阶段 7：演示包装与开源发布

目标：

- 让项目具备 star 传播能力

任务：

- 打磨 flock board UI
- 增加热力图
- 增加 replay player
- 准备 3 组 demo case
- 完成 README 首屏
- 录制 15 秒和 60 秒演示

交付物：

- 可公开视频 demo
- 首版 README
- architecture 图
- replay gif

验收标准：

- 首页能在 15 秒内说清 thesis
- demo 不依赖解释就能看懂“群飞 -> 成阵 -> 对外动作”

## 10. 时间排期

推荐按 6 周推进。

### 第 1 周

- 阶段 0
- 阶段 1 前半

目标：

- 完成 Monorepo 初始化
- 定下 shared schema
- 建立 run / artifact / event 基础库

### 第 2 周

- 阶段 1 后半
- 阶段 2 前半

目标：

- 跑通最小黑板
- 跑通 `Scout` / `Composer` / `Critic`

### 第 3 周

- 阶段 2 后半
- 阶段 3

目标：

- 跑通完整窄工作流
- 接上 `Kun / Peng / Roost`

### 第 4 周

- 阶段 4
- 阶段 5 前半

目标：

- 完成领翼评分与切换
- 完成基本 Judge 逻辑

### 第 5 周

- 阶段 5 后半
- 阶段 6

目标：

- 接 OpenClaw
- 接 Playwright
- 完成浏览器辅助发布

### 第 6 周

- 阶段 7

目标：

- 打磨 UI
- 产出 demo
- 准备开源发布

## 11. 每周必须产出的“可演示物”

为了避免做成无穷无尽的底层工程，每周都必须有可演示物。

第 1 周：

- 能新建 run
- 能看到 artifact 列表

第 2 周：

- `idea -> brief -> spec` 跑通

第 3 周：

- `Kun -> Peng -> Roost` 在 UI 中可见

第 4 周：

- 领翼能真实切换且改变调度

第 5 周：

- 一次真实的 browser-assisted publish

第 6 周：

- 一段可发社交平台的演示录像

## 12. 风险与控制

### 风险 1：先做 UI，后补逻辑

后果：

- 项目变成动画和角色切换噱头

控制方式：

- 先落 shared schema、core、event log
- UI 必须只消费真实状态，不允许写死演示脚本

### 风险 2：一开始就接太多 OpenClaw 能力

后果：

- 项目被生态复杂度拖死

控制方式：

- v1 只接最必要的 plugin route / hook / tool
- 其余能力先由 simulator 和 Playwright 承担

### 风险 3：领翼机制没有真实行为影响

后果：

- 核心 thesis 失效

控制方式：

- 领翼必须改变 RoutingEngine 结果
- 领翼必须改变摘要和优先级

### 风险 4：scope 失控

后果：

- 看起来宏大，迟迟没有 demo

控制方式：

- 只做一条 workflow
- 只保留 5 个角色
- 只保留 3 个模式

## 13. v1 Definition of Done

当以下条件全部满足时，v1 才算完成：

- 用户可从 OpenClaw 触发一次 Kunpeng run
- 系统可围绕结构化工件自动推进
- UI 中能看见 `Kun / Peng / Roost`
- 至少一次 run 中会出现并退场 `Lead Wing`
- 领翼切换会改变调度行为
- `Judge` 和 `Gatekeeper` 不可绕过
- 至少一条浏览器辅助发布链路跑通
- `Replay` 可完整回放一次 run
- README 和 demo 能在 15 秒内讲清项目 thesis

## 14. 下一阶段

v1 完成后，再考虑：

- starter-based landing page generation
- GitHub patch / PR generation
- 更细的 flock visualization
- 多 run 对比实验
- 规则配置化
- 多种领翼策略 A/B 测试

## 15. 一句话总结

先做一个“能证明领翼不是噱头”的 OpenClaw-native 群飞系统，再做更大的梦想。
