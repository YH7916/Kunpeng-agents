# Shape Runtime And External Claws Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Kunpeng runtime shape-driven instead of lead-driven, and add first-class contracts/helpers for integrating external claws such as OpenClaw and nanobot-style runtimes.

**Architecture:** Introduce a `ShapeEngine` that emits routing directives and coordination hints from current form plus artifact pressure, then route engine decisions through those directives instead of `activeLeadWing`. In parallel, extend capability contracts with external-claw metadata and provide helper builders for OpenClaw and nanobot adapters without breaking existing agent registration.

**Tech Stack:** TypeScript, Vitest, Zod, existing Kunpeng runtime/coordination packages.

---

### Task 1: Add External Claw Contracts

**Files:**
- Create: `packages/shared/src/contracts/claw-adapter.ts`
- Modify: `packages/shared/src/index.ts`
- Modify: `packages/core/src/coordination/agent-capability.ts`
- Test: `packages/shared/src/contracts/claw-adapter.test.ts`

- [ ] **Step 1: Write failing shared contract tests**
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Add external claw schema/types and export them**
- [ ] **Step 4: Extend `AgentCapability` with optional adapter metadata**
- [ ] **Step 5: Re-run shared tests**

### Task 2: Add Agent Client Builders For OpenClaw And Nanobot

**Files:**
- Create: `packages/agent-client/src/adapters.ts`
- Modify: `packages/agent-client/src/index.ts`
- Modify: `packages/agent-client/package.json`
- Test: `packages/agent-client/src/adapters.test.ts`

- [ ] **Step 1: Write failing adapter builder tests**
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement generic external claw capability builder**
- [ ] **Step 4: Implement `createOpenClawCapability` and `createNanobotCapability`**
- [ ] **Step 5: Re-run agent-client tests**

### Task 3: Introduce ShapeEngine

**Files:**
- Create: `packages/core/src/coordination/shape-engine.ts`
- Modify: `packages/core/src/coordination/index.ts`
- Modify: `packages/core/src/index.ts`
- Test: `packages/core/src/coordination/shape-engine.test.ts`

- [ ] **Step 1: Write failing shape-engine tests**
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Implement shape directives, focus, and hints**
- [ ] **Step 4: Export shape-engine types from core**
- [ ] **Step 5: Re-run shape-engine tests**

### Task 4: Route Runtime Through Shape Directives

**Files:**
- Modify: `packages/core/src/execution/router.ts`
- Modify: `packages/core/src/execution/router.test.ts`
- Modify: `packages/core/src/services/kunpeng-engine.ts`
- Modify: `packages/shared/src/schemas/event.ts`
- Test: `packages/core/src/services/kunpeng-engine.test.ts`

- [ ] **Step 1: Write failing tests for shape-driven routing and runtime events**
- [ ] **Step 2: Run tests to verify they fail**
- [ ] **Step 3: Replace lead-driven routing input with shape directives**
- [ ] **Step 4: Emit `shape.updated` events and stop using lead election to choose actions**
- [ ] **Step 5: Re-run core tests**

### Task 5: Reflect Integration In Docs

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update runtime description to say shape-driven**
- [ ] **Step 2: Add external claw integration examples for OpenClaw and nanobot**
- [ ] **Step 3: Verify docs no longer oversell lead-driven runtime**

### Task 6: Full Verification

**Files:**
- No code changes required

- [ ] **Step 1: Run `corepack pnpm typecheck`**
- [ ] **Step 2: Run `corepack pnpm test`**
- [ ] **Step 3: Run `corepack pnpm build`**
- [ ] **Step 4: Confirm all commands pass with no new failures**
