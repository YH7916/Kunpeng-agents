# Kunpeng

> 北冥有鱼，其名为鲲。化而为鸟，其名为鹏。

**Kunpeng is an artifact-first multi-agent coordination system where leadership emerges from task pressure instead of being hardcoded up front.**

It is not an "AI company simulator" and it is not a free-chat swarm.

Kunpeng focuses on two things:

- Artifacts move on a blackboard instead of agents talking endlessly.
- A temporary lead wing appears only when dependency pressure makes stronger coordination necessary.

## Why It Exists

Most multi-agent projects optimize for agent roles, prompts, and handoffs.

Kunpeng asks a different question:

> When task pressure changes, should the system itself change form?

That produces three forms:

- `Kun`: distributed sensing and exploration
- `Peng`: temporary convergence around a lead wing
- `Roost`: dissolution, archival, and replay

## What You Can Run Today

The repository currently has two runnable surfaces:

- A **narrow transformation workflow** for `idea -> brief -> spec -> critique -> launch_pack -> publish_action -> run_summary`
- A **dynamic coordination surface** where external agents register, report artifacts, and receive coordination broadcasts

### 1. Run The Narrow Workflow

```bash
corepack pnpm install
corepack pnpm simulate
```

With SQLite persistence:

```bash
corepack pnpm simulate -- --db ./.data/kunpeng.db
```

With a publish target:

```bash
corepack pnpm simulate -- --target local-demo
```

### 2. Run The Distributed Coordination Demo

```bash
corepack pnpm demo:distributed
```

This starts a local coordination server, connects three sample agents, and shows:

- `Kun` before dependencies tighten
- `Peng` when `server-agent` is pushed into the dependency center
- `Roost` after the downstream document artifact lands

If you want to run each process separately:

```bash
corepack pnpm demo:distributed:server
corepack pnpm demo:distributed:wechat
corepack pnpm demo:distributed:server-agent
corepack pnpm demo:distributed:feishu
```

### 3. Run The Coordination CLI

```bash
corepack pnpm kunpeng help
corepack pnpm kunpeng server start
corepack pnpm kunpeng status
corepack pnpm kunpeng watch
```

## Architecture

Kunpeng is a hybrid system with multiple planes:

- **Blackboard plane**: structured artifacts, lineage, replayable facts
- **Execution plane**: actors or external agents consume and produce artifacts
- **Coordination plane**: lead wing election based on dependency centrality and pressure
- **Governance plane**: fixed gates that cannot be bypassed by emergent coordination
- **Form plane**: `Kun -> Peng -> Roost`

Two implementation tracks currently coexist in the repo:

- The **workflow engine** in `packages/core` and `apps/simulator`
- The **coordination kernel** in `packages/core`, `packages/coordination-server`, and `packages/agent-client`

The workflow engine proves replayability and governance on a narrow path.
The coordination kernel is the more general direction for dynamic multi-agent integration.

## Repository Structure

```text
apps/
  kunpeng-cli/          coordination CLI
  simulator/            runnable narrow workflow
packages/
  agent-client/         websocket client for external agents
  coordination-server/  broadcast-based coordination server
  core/                 workflow engine, coordinator, lead election, replay
  openclaw-plugin/      plugin and persisted run management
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
| Kunpeng | pressure-driven | artifacts | system form and temporary coordination center |

The key idea is simple:

- dynamic coordination is allowed
- governance is not

Or in one sentence:

> Coordination can emerge. Review authority cannot.

## Verification

Verified locally on March 29, 2026:

- `corepack pnpm typecheck` ✅
- `corepack pnpm build` ✅
- `corepack pnpm test` ✅
- `corepack pnpm demo:distributed` ✅

## Current State

Kunpeng is best understood today as:

- a **runnable transformation kernel**
- a **replayable artifact-first workflow prototype**
- an **early coordination control plane** for external agents

It is not yet a full product shell with benchmarks, visual dashboards, or end-to-end deployment packaging.

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Real Architecture Direction](./docs/REAL_ARCHITECTURE.md)
- [Philosophy](./docs/PHILOSOPHY.md)
- [Distributed Demo](./examples/distributed/README.md)

## License

TBD
