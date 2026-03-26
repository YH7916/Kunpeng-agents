# Kunpeng Design Philosophy

## The Problem

Most multi-agent systems fall into two patterns:

1. **Role-playing teams** — Agents chat freely, context explodes, responsibility drifts
2. **Fixed workflows** — Hardcoded coordination, can't adapt to task structure changes

Both work, but both have fundamental limitations.

## The Insight

Watch a flock of birds. No permanent leader. No hardcoded formation rules. Yet they form perfect V-formations when needed, then disperse when the pressure drops.

**The coordination emerges from local interactions and environmental pressure.**

## Core Principles

### 1. Artifacts Over Chat

**Traditional:**
```
Agent A → Agent B: "Can you research X?"
Agent B → Agent A: "Sure, here's what I found..."
Agent A → Agent C: "Based on B's research..."
```

**Kunpeng:**
```
Scout → [idea artifact] → Blackboard
Composer reads [idea] → produces [brief] → Blackboard
Critic reads [brief] → produces [critique] → Blackboard
```

No chat history. Only structured artifacts with clear lineage.

### 2. Emergent Leadership

**Traditional:**
- Manager agent always coordinates
- Or: Round-robin handoffs
- Or: Fixed workflow graph

**Kunpeng:**
- Leadership emerges when task pressure rises
- Based on: dependency centrality, rework pressure, external actions
- Lead wing steps down when pressure drops

### 3. Three States, Not Infinite

**Traditional:**
- Agents can be in any state
- Hard to reason about system behavior

**Kunpeng:**
- Only three modes: Kun (explore) → Peng (converge) → Roost (complete)
- Clear transitions based on measurable signals
- System behavior is predictable and explainable

## When to Use Kunpeng

✅ **Good fit:**
- Tasks with variable coordination needs
- Need to explain why decisions were made
- Want visual replay of agent behavior
- Artifact-centric workflows (specs, drafts, reviews)

❌ **Not a good fit:**
- Simple linear workflows (use LangGraph)
- Need real-time conversation (use Swarm)
- Agents need long-term memory across runs
- Require complex branching logic

## Design Trade-offs

### We chose: Explainability over autonomy
Every mode transition, every lead change is based on measurable signals. You can always answer "why did this happen?"

### We chose: Structure over flexibility
Only predefined artifact types. Only three modes. This limits what you can do, but makes the system understandable.

### We chose: Visualization over speed
Every decision is logged for replay. This adds overhead, but makes the system observable.

## Inspiration

- **Boids algorithm** — Flocking from simple rules
- **Blackboard architecture** — Shared knowledge space
- **Actor model** — Isolated, message-driven execution
- **Zhuangzi's 逍遥游** — Freedom through natural transformation

## Not Goals

- ❌ General-purpose agent framework
- ❌ Fully autonomous "AI company"
- ❌ Unlimited agent-to-agent communication
- ❌ Replace human judgment

## Success Criteria

A successful Kunpeng run should:
1. Show clear mode transitions (Kun → Peng → Roost)
2. Explain why lead wing emerged and stepped down
3. Produce traceable artifact lineage
4. Be replayable with full context

If you can't explain why something happened, the system failed.
