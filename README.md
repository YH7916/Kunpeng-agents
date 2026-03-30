# Kunpeng

> 北冥有鱼，其名为鲲。化而为鸟，其名为鹏。

**Artifact-first multi-agent runtime with form transitions, governance gates, replayable runs, and an optional ZeroClaw-oriented optimization plugin.**

## 核心特性

- **工件优先运行时**: 以 artifact、event、gate 驱动多 agent 协作
- **形态主驱动**: `Kun -> Peng -> Roost` 不只是状态标签，而是真实改变路由、上下文压缩和关键路径
- **治理与回放**: Gate、人工审批、timeline、replay、SQLite 持久化
- **ZeroClaw 优先接入**: 外部 claw 接入面优先面向 ZeroClaw 这类原生轻量 runtime
- **外部 claw 接入契约**: 可为 ZeroClaw、nanobot 或其他轻量 runtime 构造统一能力描述

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 运行多 Agent 协调原型

```bash
corepack pnpm simulate
```

With SQLite persistence:

```bash
corepack pnpm simulate -- --db ./.data/kunpeng.db
```

### 3. 运行分布式协调 demo

```bash
corepack pnpm demo:distributed
```

### 4. 运行 ZeroClaw / MCP 优化插件

测试分类器：

```bash
node --import tsx packages/openclaw-plugin/src/cli.ts "fix typo"
```

作为 MCP Server 使用：

```json
{
  "mcpServers": {
    "kunpeng-optimizer": {
      "command": "node",
      "args": ["--import", "tsx", "packages/openclaw-plugin/src/server.ts"]
    }
  }
}
```

### 5. 为外部 claws 构造接入能力

ZeroClaw:

```ts
import { createZeroClawCapability } from "@kunpeng/agent-client";

const capability = createZeroClawCapability({
  id: "zeroclaw-worker",
  endpoint: "stdio://kunpeng-mcp",
  canProduce: ["optimization_plan"],
  canConsume: ["task_prompt"],
  reliability: 0.92,
});
```

Nanobot / Interview-Copilot style bridge:

```ts
import { createNanobotCapability } from "@kunpeng/agent-client";

const capability = createNanobotCapability({
  id: "nanobot-gateway",
  endpoint: "ws://127.0.0.1:18820",
  canProduce: ["message", "trace"],
  canConsume: ["command", "reply"],
  reliability: 0.88,
});
```

Interview-Copilot / nanobot 本地联调：

```bash
corepack pnpm dev:interview-copilot:start
```

More details: [docs/INTERVIEW_COPILOT_BRIDGE.md](./docs/INTERVIEW_COPILOT_BRIDGE.md)

## 架构

```
packages/
├── core/                 # runtime、coordination、replay、optimization
├── coordination-server/  # 分布式协调服务
├── agent-client/         # 外部 agent / claw 接入
├── openclaw-plugin/      # OpenClaw 成本优化插件
├── playwright-adapter/   # 浏览器动作适配层
└── shared/               # schemas、contracts、constants
```

---

## Architecture

Kunpeng is a hybrid system with multiple planes:

- **Blackboard plane**: structured artifacts, lineage, replayable facts
- **Execution plane**: actors or external agents consume and produce artifacts
- **Coordination plane**: form transitions driven by dependency pressure and external action windows
- **Governance plane**: fixed gates that cannot be bypassed by emergent coordination
- **Optimization plane**: optional model routing and cost tracking for ZeroClaw / MCP workloads
- **Form plane**: `Kun -> Peng -> Roost`

Two implementation tracks currently coexist in the repo:

- The **runtime / coordination kernel** in `packages/core`, `packages/coordination-server`, and `packages/agent-client`
- The **optimizer plugin** in `packages/openclaw-plugin`

The runtime proves replayability, governance, and form-driven coordination on a narrow path.
The optimization plugin shows how Kunpeng can package one concrete capability for immediate use while external claws stay swappable.

## Repository Structure

```text
apps/
  kunpeng-cli/          coordination CLI
  simulator/            runnable narrow workflow
packages/
  agent-client/         websocket client for external agents
  coordination-server/  broadcast-based coordination server
  core/                 runtime core, form coordination, replay, optimization
  openclaw-plugin/      MCP optimizer plugin and persisted run management
  playwright-adapter/   browser automation adapter
  shared/               schemas, contracts, constants
examples/
  distributed/          multi-agent coordination demo
docs/
  ARCHITECTURE.md
  REAL_ARCHITECTURE.md
  PHILOSOPHY.md
```

## What Makes Kunpeng Different

| Approach | Coordination | Main Unit | What Changes |
|----------|--------------|-----------|--------------|
| Fixed workflow systems | predefined | tasks | almost nothing |
| Free-chat swarms | conversational | messages | who talks |
| Kunpeng | form-driven | artifacts | system shape, routing, and governance timing |

The key idea is simple:

- dynamic coordination is allowed
- governance is not

Or in one sentence:

> Coordination can emerge. Review authority cannot.

## Verification

Verified locally on March 30, 2026:

- `corepack pnpm typecheck`
- `corepack pnpm build`
- `corepack pnpm test`

## Current State

Kunpeng is best understood today as:

- a **replayable artifact-first runtime kernel**
- a **shape-driven multi-agent coordination prototype**
- an **early distributed control plane** for external agents
- an **optional MCP optimization plugin** ready for ZeroClaw-style integration

It is not yet a full product shell with benchmarks, visual dashboards, or end-to-end deployment packaging.

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Real Architecture Direction](./docs/REAL_ARCHITECTURE.md)
- [Philosophy](./docs/PHILOSOPHY.md)
- [Distributed Demo](./examples/distributed/README.md)

## License

TBD
