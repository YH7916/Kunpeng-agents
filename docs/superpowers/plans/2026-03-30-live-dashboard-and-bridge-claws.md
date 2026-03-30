# Live Dashboard And Bridge Claws Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the dashboard consume live coordination updates and add a reusable websocket bridge claw adapter for local runtimes such as Interview-Copilot / nanobot.

**Architecture:** Add an observer-safe coordination envelope so the server can broadcast snapshots to both registered claws and passive viewers, then teach the dashboard to hydrate its local state from that envelope over WebSocket. In parallel, add a bridge claw adapter that connects a local websocket bridge to Kunpeng and converts inbound events into artifact reports using a caller-supplied mapper.

**Tech Stack:** TypeScript, Vitest, Vite, WebSocket, existing Kunpeng coordination/runtime packages.

---

### Task 1: Coordination Envelope

**Files:**
- Create: `packages/shared/src/contracts/coordination-feed.ts`
- Modify: `packages/shared/src/index.ts`
- Test: `packages/shared/src/contracts/coordination-feed.test.ts`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Add shared coordination envelope schema/types**
- [ ] **Step 4: Re-run shared tests**

### Task 2: Observer Broadcast Support

**Files:**
- Create: `packages/coordination-server/src/coordination-envelope.ts`
- Modify: `packages/coordination-server/src/server.ts`
- Modify: `packages/coordination-server/src/index.ts`
- Test: `packages/coordination-server/src/coordination-envelope.test.ts`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Add envelope builder and observer-aware broadcasting**
- [ ] **Step 4: Re-run coordination-server tests**

### Task 3: Dashboard Live Feed

**Files:**
- Create: `apps/dashboard/src/coordination-feed.ts`
- Modify: `apps/dashboard/src/app.ts`
- Modify: `apps/dashboard/src/main.ts`
- Test: `apps/dashboard/src/coordination-feed.test.ts`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Add state hydration from coordination envelope**
- [ ] **Step 4: Add browser websocket subscription in dashboard main**
- [ ] **Step 5: Re-run dashboard tests**

### Task 4: Bridge Claw Adapter

**Files:**
- Create: `packages/agent-client/src/bridge-claw.ts`
- Modify: `packages/agent-client/src/index.ts`
- Test: `packages/agent-client/src/bridge-claw.test.ts`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Implement a reusable websocket bridge claw adapter**
- [ ] **Step 4: Add helper types for bridge event mapping**
- [ ] **Step 5: Re-run agent-client tests**

### Task 5: Docs And Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document live dashboard feed and bridge claw usage**
- [ ] **Step 2: Run `corepack pnpm typecheck`**
- [ ] **Step 3: Run `corepack pnpm test`**
- [ ] **Step 4: Run `corepack pnpm build`**
