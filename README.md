# Kunpeng 🦅

**Agents don't chat. Artifacts flow. Leadership emerges.**

> Multi-agent system where coordination emerges from task pressure — like birds forming a V-formation.

[🎬 Demo Coming Soon]

---

## Why Different?

Unlike traditional frameworks with hardcoded workflows, Kunpeng lets agents self-organize based on artifact dependencies and task pressure.

| Framework | Coordination | Artifact-First | Emergent Leadership | Visual Replay |
|-----------|:------------:|:--------------:|:-------------------:|:-------------:|
| LangGraph | Fixed graph | ❌ | ❌ | ❌ |
| Swarm | Handoff rules | ❌ | ❌ | ❌ |
| **Kunpeng** | **Emergent** | **✅** | **✅** | **✅** |

---

## Quick Start

```bash
# Install dependencies
corepack pnpm install

# Run minimal example (see output in 5 seconds)
corepack pnpm quickstart

# Or run interactive demo with visualization
corepack pnpm dashboard:demo
# Open http://localhost:3100 to see the flock in action
```

---

## Core Philosophy

**不让 Agent 闲聊，让工件流动**
Structured artifact flow replaces free-form chat

**不把中枢写死，让中枢涌现**
Coordination emerges from task pressure, not hardcoded hierarchy

---

## How It Works

### Traditional Approach (LangGraph/Swarm)

```python
# Hardcoded coordination
workflow = StateGraph()
workflow.add_node("researcher", research)
workflow.add_node("writer", write)
workflow.add_edge("researcher", "writer")  # Fixed flow
```

### Kunpeng Approach

```typescript
// Leadership emerges from task pressure
const engine = new KunpengEngine({
  agents: [Scout, Composer, Critic, Envoy],
  // No hardcoded edges - coordination emerges
})

await engine.run({ idea: "..." })
// System automatically decides who leads based on:
// - Artifact dependencies
// - Rework pressure
// - External actions needed
```

---

## Three States of Coordination

### 🐟 Kun Mode — Exploration
*Distributed, sensing, gathering momentum*

- Agents explore independently
- Weak coordination
- Context accumulates on blackboard

### 🦅 Peng Mode — Formation
*Converging, leading, riding the wind*

- Tasks become tightly coupled
- Lead wing emerges temporarily
- Information compresses to critical path

### 🏠 Roost Mode — Completion
*Settling, archiving, dispersing*

- Lead wing steps down
- Run archived for replay
- System resets for next cycle

> 💡 **Deep dive:** Read the [Design Philosophy](./docs/PHILOSOPHY.md) to understand the "why" behind these choices.

**The entire mode transition logic is ~90 lines of pure TypeScript:**

```typescript
class ModeCoordinator {
  private mode: Mode = "kun";

  public update(signals: ModeSignals): ModeTransitionResult | null {
    const from = this.mode;

    if (from === "kun" && shouldEnterPeng(signals)) {
      this.mode = "peng";
    } else if (from === "peng" && shouldEnterRoost(signals)) {
      this.mode = "roost";
    }

    return from !== this.mode ? { from, to: this.mode, reason: "..." } : null;
  }
}

function shouldEnterPeng(s: ModeSignals): boolean {
  return s.reworkOpen > 0 ||
         s.externalActionPending ||
         s.dependencyDensity >= 0.9 ||
         s.crossAgentHandoffs >= 3;
}
```

No heavy state machine libraries. No magic. Just clear logic you can read and understand.

---

## Why Kunpeng

大多数多 Agent 项目会走向两个方向：

- 角色扮演式团队协作
- 固定层级式工作流编排

这两条路线都能跑，但也都有明显问题：

- 对话历史会快速膨胀
- 责任会在群聊里漂移
- 指挥中心经常被写死
- 系统难以根据任务结构变化自动重组

`Kunpeng` 想做的是另一条路线：

- 以黑板式工件流代替自由对话
- 以鸟群协同代替办公室拟人
- 以“鲲态 / 鹏态 / 归巢”代替固定流水线
- 以“领翼”代替永久指挥官

它不是又一个“AI 创业公司模拟器”。  
它更像一个**鸟群式控制平面**。

## Core Thesis

`Kunpeng` 的核心 thesis 只有两句：

1. **Do not hardcode the command center. Let it emerge.**
2. **Do not make agents talk. Make artifacts flow.**

也就是说：

- 协调中心不应该是一个永久身份
- 协调中心应该是系统在当前压力下临时涌现出来的状态
- Agent 的协作重点不在聊天，而在对工件的生产、审核、路由和归档

## Worldview

`Kunpeng` 使用道家“鲲鹏”作为系统组织形态的世界观，而不是作为装饰性命名。

### 鲲态 `Kun`

分散、潜游、感知、蓄势。

- 多个角色并行探索
- 中枢极弱
- 对外动作少
- 上下文主要沉积在黑板上

### 鹏态 `Peng`

成阵、展翼、收敛、乘风。

- 任务依赖开始高度耦合
- 某个节点临时成为“领翼”
- 信息开始向关键路径压缩
- 系统形成统一方向，对外执行增强

### 归巢 `Roost`

收束、沉淀、复盘、散开。

- 领翼退场
- 本轮 run 被归档
- 群体恢复分散
- 为下一次运行沉淀记忆

## What Makes It Different

| Project | Core Metaphor | Coordination Style | What You Actually Watch |
| --- | --- | --- | --- |
| [`edict`](https://github.com/cft0808/edict) | 官僚制 / 三省六部 | 固定中枢 + 固定审核 | 制度流转 |
| [`agency-agents`](https://github.com/msitarzewski/agency-agents) | 专家团队 | 人格化 handoff | 专家协作 |
| [`OpenClaw`](https://github.com/OpenClaw/OpenClaw) | AI assistant gateway | Runtime / tools / channels | 执行能力 |
| `Kunpeng` | 鸟群 / 鲲鹏 | 工件流 + 涌现式领翼 + 固定治理 | 群飞成阵 |

`Kunpeng` 的重点不是“谁更像人”，而是：

- 谁正在成为当前依赖图的耦合中心
- 为什么它会暂时获得协调权
- 为什么它会退场
- 这种组织变化是否真的改变了系统行为

## Architecture

`Kunpeng` 不是单一黑板架构，而是一个混合系统：

- **黑板数据面**
  负责结构化工件流
- **Actor 执行面**
  负责异步执行、重试、超时、并发
- **涌现式控制面**
  负责“领翼”升级和退场
- **固定治理面**
  负责 Judge / Gatekeeper，防止系统变成噱头
- **模式面**
  负责 `Kun / Peng / Roost` 状态切换

```mermaid
flowchart TB
  U[User / External World]
  O[OpenClaw Runtime]
  P[Kunpeng Plugin]
  B[Blackboard Data Plane]
  A[Actor Runtime]
  C[Emergent Coordination Plane]
  G[Governance Gates]
  D[Dashboard / Replay]
  X[Browser / GitHub / CI]

  U --> O
  O --> P
  P --> B
  P --> A
  A --> B
  B --> C
  C --> A
  G --> A
  G --> B
  A --> X
  B --> D
  C --> D
  G --> D
```

### System Layers

#### 1. External World

- 用户输入
- 人工审批
- GitHub / 浏览器 / CI / 社交平台

#### 2. Blackboard

系统共享事实层，只存结构化工件，不存自由聊天历史。

v1 工件包括：

- `idea`
- `brief`
- `spec`
- `task`
- `draft`
- `critique`
- `decision`
- `launch_pack`
- `action`
- `run_summary`

#### 3. Actor Runtime

固定角色以 Actor 方式订阅工件和事件。

v1 固定角色：

- `Scout` 觅羽
- `Composer` 筑羽
- `Critic` 衡羽
- `Envoy` 行羽
- `Archivist` 归羽

#### 4. Emergent Coordination

系统没有永久 leader。  
只有在 `Peng` 模式下，某个节点临时升格为：

**Lead Wing / 领翼**

领翼只获得：

- 调度权
- 优先级重排权
- 信息压缩权
- 对外动作聚合权

领翼不会获得：

- 最终审核权
- 安全边界豁免
- 永久统治权

#### 5. Governance

治理层固定存在，不可动态化。

v1 至少包括：

- `Judge`
- `Gatekeeper`

设计原则：

> 协调权可以涌现，审查权不能涌现。

## How Leadership Emerges

“领翼”不是谁说话多谁当，也不是固定轮换。

它来自一个综合判断：

- 依赖中心性
- 跨域连接度
- 外部交互强度
- 返工压力
- 历史可靠性
- 抖动惩罚

也就是说，谁最接近**当前任务图中的关键耦合位置**，谁才会短暂获得协调权。

系统还会使用：

- 升级阈值
- 降级阈值
- 冷却时间
- 最短持有时长

来防止“领翼”频繁振荡。

## Why This Is Not Just a Pretty Concept

如果“领翼”只改变头像，不改变行为，那这个项目就没有意义。

所以 `Kunpeng` 的最低标准是：

- 领翼变化必须改变任务路由
- 领翼变化必须改变工件优先级
- 领翼变化必须改变全局摘要
- 系统必须能解释“为什么它成为领翼”
- 系统必须能解释“为什么它退场”
- 用户必须能回放完整 run

这也是 `Kunpeng` 和“角色切换动画”之间的边界。

## OpenClaw-Native

`Kunpeng` 不重造 OpenClaw，也不只是一个 UI 皮肤。

它会以 **OpenClaw-native plugin** 的形态运行：

- 使用 OpenClaw 作为 runtime / tools / channel integration 基座
- 把 `Kunpeng` 的 artifact bus、领翼机制、状态切换和 replay 叠加在上面
- 再通过独立 Dashboard 展示鸟群组织形态和工件流

可以简单理解为：

- **OpenClaw** 负责执行世界
- **Kunpeng** 负责组织世界

## V1 Scope

第一版不会做通用框架，也不会追求“自动生成整个 SaaS 公司”。

v1 只做一条窄工作流：

`idea -> brief -> spec -> critique -> launch_pack -> publish_action -> browser-assisted publish -> run_summary`

v1 重点证明三件事：

- 鸟群模式切换真的存在
- 领翼会真的改变调度行为
- 整个运行过程可以被看见、被解释、被回放

## Roadmap

### Phase 0

- Monorepo 初始化
- Shared schema 定稿
- Dashboard / Plugin 基础脚手架

### Phase 1

- Blackboard
- Event log
- Run timeline

### Phase 2

- Actor runtime
- 5 个固定角色

### Phase 3

- `Kun / Peng / Roost`
- 模式切换解释层

### Phase 4

- Lead Wing 评分
- 升级 / 降级 / 冷却
- RoutingEngine 接入

### Phase 5

- Judge / Gatekeeper
- 返工与审核闭环

### Phase 6

- OpenClaw plugin integration
- Playwright adapter
- browser-assisted publish

### Phase 7

- Flock board UI
- Replay player
- Demo packaging

更详细的计划见：

- [Architecture](./docs/ARCHITECTURE.md)
- [Implementation Plan](./docs/IMPLEMENTATION_PLAN.md)

## Current State

当前仓库已经是一个**可运行、可回放、可演示**的“小而美”多 Agent 内核。

已经稳定落地的主线包括：

- `packages/shared`
  统一 schema、publish target registry、presentation labels 和 draft profile
- `packages/core`
  engine、mode transition、lead election、blackboard、manual approval 主线
- `packages/openclaw-plugin`
  持久化 service、run/replay/approval routes、start tool
- `packages/playwright-adapter`
  prefill-only browser publish adapter
- `apps/simulator`
  一条窄而完整的 CLI workflow runner
- `apps/dashboard`
  signal wall、run registry、approval queue、target matrix、target detail、replay、export、browser-assisted publish demo

当前验证状态：

- `corepack pnpm --filter @kunpeng/dashboard test` 通过
- `corepack pnpm typecheck` 通过
- `corepack pnpm build` 通过

## Quick Start

先安装依赖：

```bash
corepack pnpm install
```

如果你想先看最直接的可视化效果，推荐直接跑演示入口：

```bash
corepack pnpm dashboard:demo
```

这个命令现在会在终端里直接打印推荐访问链接，包括首页、pending replay、approved replay、常用筛选页和 target detail。

然后打开：

- 首页阵列视图：`http://localhost:3000/`
- target detail：`http://localhost:3000/targets/local-demo`
- target registry API：`http://localhost:3000/api/publish-targets`

如果你想从 CLI 看最小主线：

```bash
corepack pnpm simulate
```

如需把 run 持久化到 SQLite：

```bash
corepack pnpm simulate -- --db ./.data/kunpeng.db
```

如需专门演示人工审批分支和 publish lane：

```bash
corepack pnpm simulate -- --await-approval --target local-studio
corepack pnpm simulate -- --approve --target local-demo
corepack pnpm simulate -- --reject --target local-demo
```

如需先手动 seed 再启动 dashboard：

```bash
corepack pnpm dashboard:seed
corepack pnpm dashboard
```

第一次使用本地 browser-assisted publish demo 时，需要先安装 Playwright 浏览器：

```bash
corepack pnpm exec playwright install chromium
```

## Demo Walkthrough

如果你要在 60 秒内给别人演示，推荐按这条路径：

1. 运行 `corepack pnpm dashboard:demo`
2. 首页先看 `Signal Wall`，讲 mode mix、lane mix 和 approval pressure
3. 再看 `Operator Deck` 和 `Run Registry`，说明入口、筛选和 replay 主线
4. 打开一个 pending replay，展示 `Flight Track`、`Timeline Pulse` 和人工审批入口
5. 再打开一个 approved replay，展示 `Resolved Publish Snapshot`、`Resolved Draft Payload` 和本地 publish 预填

## Reuse Decisions

为了把系统做成“小而美”的可维护内核，当前实现只复用了少量、边界清晰的能力：

- [`zod`](https://github.com/colinhacks/zod)
  用来稳定 `shared` 合同层，避免 schema 漂移
- [`xstate`](https://github.com/statelyai/xstate)
  只用于 `Kun / Peng / Roost` 的模式切换，不把整个系统绑成重状态机框架
- [`edict`](https://github.com/cft0808/edict)
  主要借鉴“固定治理不可绕过”和“状态流转必须有合法路径校验”这两个工程原则

当前**没有**直接引入更重的 multi-agent 编排框架，原因是：

- v1 的目标是先验证 artifact flow 和 emergent lead
- 过早接入大框架会让 OpenClaw 集成边界变厚
- 现在这套内核更适合作为后续 SQLite / OpenClaw / Dashboard 的稳定基座

## Current Persistence Edge

当前内核支持两种 blackboard 形态：

- `InMemoryBlackboard`
  适合快速仿真和测试
- `SqliteBlackboard`
  适合把 `run / artifact / edge / event` 持久化到本地文件，给后续 dashboard 和 OpenClaw integration 使用

为了保持依赖最小，SQLite 版本目前基于 Node 内建 `node:sqlite`。这让 v1 继续保持轻量，但如果后续需要更稳定的生产级兼容层，可以再切到 Drizzle + libSQL / better-sqlite3。

## Current Plugin Seam

`packages/openclaw-plugin` 当前提供的是一层很薄的集成外壳，而不是完整 OpenClaw 运行时实现。

目前已经包括：

- `registerKunpengPlugin`
  注册 service、routes、tools
- `routes.runs`
  启动 run、列出 run、读取单次 run 元信息
- `routes.replay`
  读取持久化 replay
- `tools.startKunpengRun`
  从一条 idea 直接启动持久化 run

这层设计的重点是先稳定“接入边界”，后续再接 OpenClaw 真正的 hook / session / tool runtime。

## Current Dashboard

`apps/dashboard` 当前是一个本地轻量可视化层：

- 首页以 signal wall / run array / approval array 的方式展示当前运行态势
- 首页显示持久化 run 列表
- 首页可直接提交新 idea 启动 run
- 首页显示待审批队列
- 首页支持按 `approval / mode / target` 组合筛选 run，并提供 quick slices 快速切到常用视角
- 首页显示 `Publish Target Matrix`，把 target metadata、能力边界和文案 profile 直接可视化
- 首页每张 run card 直接展示 mode flow、target、lead history、artifact/event 计数
- `/targets/:key` 提供单个 publish target 的 detail page，集中展示 selector binding、query defaults、destination preview 和 sample prefill URL
- `/runs/:id` 显示单次 replay、artifact 列表、timeline、resolved publish snapshot 和 artifact lineage
- 列表页和 replay 页都支持 `rerun`
- replay 页可对 `publish_action` 做人工 `approve / reject`
- replay 页显示人工审批历史
- replay 页显示 `Publish Profile`，把当前 run 对应 target 的 title/footer/run-id 策略说明出来
- replay 页把 lineage 压成 root / relay / terminal 三种可扫描关系，方便快速理解工件链路
- replay 页在人工批准后可直接打开本地 browser-assisted publish demo，并把草稿预填到浏览器页面
- 首页启动表单和 simulator CLI 都可以在 run 启动时选择 `publishTargetKey`
- 当前已内置两个 active 本地 target：`local-demo` 和 `local-studio`，用于验证多目标选择器与页面路径
- 当前还保留一个 prototype target：`github-issue-draft`，用于把 GitHub issue 新建页的 URL query 预填能力先收进 registry，但不会出现在可启动入口
- `publish_action` 现在会带上 `targetKey / destinationPath / field selectors`
- dashboard 会基于 target draft profile 生成对应 copy 预览，目前已支持 `hero-first / draft-first`、`bullets / lines / none`、`full / compact / none`
- target registry 现在还能声明 `prefillStrategy`，本地 target 走 DOM selector，GitHub prototype 走 URL query prefill
- GitHub prototype 还会声明默认 query 参数，例如 `labels` 和 `template`，dashboard/API 会把这些默认值直接展示出来
- replay 页支持导出 replay JSON、artifacts JSON、timeline Markdown
- `/api/runs` 支持按 `approval / mode / target` 查询参数过滤
- `/api/publish-targets` 暴露共享 target registry，返回 default target、startable target keys、完整 target metadata，以及统一的 presentation labels / selector bindings
- `/api/runs/:id/publish/open` 可在人工批准后触发本地 publish draft 预填
- `/api/runs/:id/rerun`、`/api/replay/:id`、`/api/approvals`、`/api/approvals/:id`、`/health` 提供简单 JSON 输出

它直接消费 plugin service 的持久化数据，因此目前已经能形成：

`KunpengEngine -> SqliteBlackboard -> openclaw-plugin service -> dashboard`

当前人工审批会被持久化为 `decision` artifact，并进入 replay 时间线，因此审批结果也能被回放和导出。

现在这条审批链路已经不再只是“run 结束后的附加记录”：

- plugin 启动的 run 会在 `publish_action` 通过自动 gate 后进入 `awaiting_approval`
- 人工 `approve / reject` 会写入 `decision` artifact
- 内核会根据人工决策把 run 收束为 `completed` 或 `failed`

当前 publish 预填链路也已经被压成统一主线：

- target registry 定义目标路径、字段选择器、可用性和文案 profile
- shared presenter 负责把 target metadata 解释成 UI / API 可直接消费的标签和字段绑定
- launch pack 产出 publish draft
- publish action 解析 target metadata，保持 payload 简洁
- dashboard / simulator / replay 共用同一套 target 解析逻辑
- Playwright adapter 只负责打开页面并预填，不自动提交

## Repository Layout

计划中的仓库结构：

```text
apps/
  dashboard/
  simulator/
packages/
  core/
  openclaw-plugin/
  playwright-adapter/
  shared/
docs/
  ARCHITECTURE.md
  IMPLEMENTATION_PLAN.md
```

## Inspirations

`Kunpeng` 受这些项目启发，但不会重复它们的叙事和架构假设：

- [`cft0808/edict`](https://github.com/cft0808/edict)
- [`OpenClaw/OpenClaw`](https://github.com/OpenClaw/OpenClaw)
- [`whiteducksoftware/flock`](https://github.com/whiteducksoftware/flock)
- [`langchain-ai/langgraph`](https://github.com/langchain-ai/langgraph)
- [`openai/swarm`](https://github.com/openai/swarm)

## Planned Demo

理想的第一支演示视频应该只讲一个故事：

1. 用户输入一句想法
2. 系统在 `Kun` 模式下分散探索
3. 压力上升后进入 `Peng`
4. 某个节点成为 `Lead Wing`
5. `launch_pack` 被收敛出来
6. 浏览器被打开并预填发布页面
7. 系统进入 `Roost`
8. 用户回放整次群飞

如果这个故事不成立，`Kunpeng` 就不成立。

## Current Documents

- [Architecture](./docs/ARCHITECTURE.md)
- [Implementation Plan](./docs/IMPLEMENTATION_PLAN.md)

## License

TBD
