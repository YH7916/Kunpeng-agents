# Kunpeng 🦅

> 北冥有鱼，其名为鲲。化而为鸟，其名为鹏。
>
> *In the Northern Ocean there is a fish, called the Kun. It transforms into a bird, called the Peng.*

**A multi-agent system that transforms like the Kunpeng — coordination emerges from pressure, not from design.**

---

## The Core Idea

Most multi-agent systems use office metaphors: managers, workers, handoffs.

Kunpeng uses a **natural metaphor**: a flock that forms and dissolves based on environmental pressure.

**不让 Agent 闲聊，让工件流动**
Artifacts flow on a blackboard. No chat history.

**不把中枢写死，让中枢涌现**
Lead wing emerges from dependency structure, not from hierarchy.

---

## Three Forms

### 🐟 Kun Form — Distributed Sensing

Agents explore independently. Artifacts accumulate. No center yet.

### 🦅 Peng Form — Emergent Formation

Pressure rises. Dependencies tighten. A lead wing emerges at the dependency center.

### 🏠 Roost Form — Natural Dissolution

Task complete. Formation dissolves. Run archived for replay.

**Transformation is not choice. It's response to pressure.**

---

## Quick Start

```bash
# Install dependencies
corepack pnpm install

# Run a simple workflow
corepack pnpm simulate

# With SQLite persistence
corepack pnpm simulate -- --db ./.data/kunpeng.db

# Specify publish target
corepack pnpm simulate -- --target local-demo
```

---

## How Lead Wing Emerges

Lead wing is not elected. It's **pushed to that position by the dependency graph.**

When an agent sits at the center of artifact dependencies, it naturally becomes the coordination point.

When dependencies shift, the lead wing shifts. Automatically.

```typescript
// Lead election based on dependency centrality
function scoreAgent(agent, artifacts, edges) {
  const centrality = countLinkedEdges(agent, edges);
  const reworkPressure = agent === 'composer' && hasRework ? 1.8 : 0;
  const externalIo = agent === 'envoy' && needsPublish ? 2.8 : 0;

  return centrality + reworkPressure + externalIo + reliability - churnPenalty;
}
```

No voting. Just physics.

---

## Architecture

Kunpeng is not a single blackboard system. It's a **transformation engine** with multiple planes:

**Blackboard Plane** — Artifact flow
- Structured artifacts only (idea → brief → spec → critique → launch_pack → publish_action)
- No chat history
- Clear lineage

**Actor Plane** — Execution
- Fixed roles: Scout, Composer, Critic, Envoy, Archivist
- Subscribe to artifacts and events
- Produce new artifacts

**Coordination Plane** — Emergent leadership
- Lead wing emerges in Peng form
- Based on dependency centrality, rework pressure, external actions
- Steps down when pressure drops

**Governance Plane** — Fixed gates
- Judge and Gatekeeper cannot be bypassed
- Coordination can emerge,审查权不能涌现

**Form Plane** — Transformation
- Kun → Peng → Roost
- Triggered by measurable pressure signals
- Not a state machine, a natural response

---

## Example: Watching the Transformation

```
$ corepack pnpm simulate

Kun Form — Distributed sensing
├─ scout: exploring idea space
├─ composer: drafting initial structure
└─ artifacts accumulating on blackboard

⚡ Pressure rising: dependency density 0.92
⚡ Transformation: Kun → Peng

Peng Form — Formation emerges
├─ lead wing: composer (score 3.8)
│  └─ reason: at dependency center, rework pressure high
├─ critic: reviewing spec
└─ envoy: preparing publish action

⚡ Lead wing shift: composer → envoy (score 4.2)
   └─ reason: external action window opened

⚡ Transformation: Peng → Roost

Roost Form — Dissolution
├─ publish completed
├─ run archived
└─ formation dissolved

Mode journey: kun → peng → roost
Lead history: composer(3.8) → envoy(4.2)
```

---

## Why Kunpeng Is Different

| Approach | Coordination | Metaphor | What Changes |
|----------|:------------:|----------|--------------|
| LangGraph | Fixed graph | Assembly line | Nothing — workflow is hardcoded |
| Swarm | Handoff rules | Office team | Who's talking — but structure stays same |
| **Kunpeng** | **Emergent** | **Flock transformation** | **System form itself — Kun ↔ Peng ↔ Roost** |

Most systems ask: "Who should do this task?"

Kunpeng asks: "What form should the system take right now?"

---

## Repository Structure

```
apps/
  simulator/          # CLI workflow runner
packages/
  core/              # Transformation engine, lead election, blackboard
  openclaw-plugin/   # OpenClaw integration layer
  playwright-adapter/ # Browser automation adapter
  shared/            # Shared schemas and types
docs/
  PHILOSOPHY.md      # Deep dive into the Kunpeng metaphor
  ARCHITECTURE.md    # Technical architecture
```

---

## Current State

The repository is a **runnable, replayable, demonstrable** transformation kernel.

Verification status:
- `corepack pnpm typecheck` ✅
- `corepack pnpm build` ✅
- `corepack pnpm simulate` ✅

---

## Inspiration

- **Boids algorithm** — Complex flocking from simple local rules
- **Blackboard architecture** — Shared knowledge space
- **Actor model** — Message-driven coordination
- **庄子《逍遥游》** — Transformation as natural response, not deliberate choice

The Kun doesn't "decide" to become Peng. The pressure makes it inevitable.

---

## License

TBD
