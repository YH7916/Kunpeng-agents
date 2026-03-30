# Repo Repair Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore GSD planning health, complete query-parameter publish prefill behavior, and align the documented demo entrypoint with the runnable repo.

**Architecture:** This repair keeps scope tight. `.planning` becomes the authoritative GSD surface again, `playwright-adapter` gains a tested query-param path without taking a dependency on the full publish-target registry, and the root workspace exposes an explicit demo command that matches the docs.

**Tech Stack:** Markdown planning docs, GSD CLI tooling, TypeScript, Vitest, Playwright package, pnpm workspaces

---

### Task 1: Repair Active GSD Planning Surface

**Files:**
- Modify: `D:\Projects\Kunpeng-agents\.planning\PROJECT.md`
- Modify: `D:\Projects\Kunpeng-agents\.planning\ROADMAP.md`
- Create: `D:\Projects\Kunpeng-agents\.planning\phases\01-runtime-kernel\`
- Create: `D:\Projects\Kunpeng-agents\.planning\phases\02-bridges-and-distributed-control\`
- Create: `D:\Projects\Kunpeng-agents\.planning\phases\03-publish-and-visibility\`
- Create: `D:\Projects\Kunpeng-agents\.planning\phases\04-release-hardening\`
- Create/Modify: `D:\Projects\Kunpeng-agents\.planning\STATE.md`
- Create/Modify: `D:\Projects\Kunpeng-agents\.planning\config.json`

- [ ] Rewrite `PROJECT.md` into the GSD-required section structure while preserving current repo intent.
- [ ] Rewrite `ROADMAP.md` into four phases that match the current repository surface.
- [ ] Create the four matching phase directories.
- [ ] Run GSD health repair to generate missing `STATE.md` and `config.json`.
- [ ] Re-run health validation and confirm the missing-state/config errors are gone.

### Task 2: Add a Failing Query-Param Prefill Test

**Files:**
- Create: `D:\Projects\Kunpeng-agents\packages\playwright-adapter\src\index.test.ts`
- Modify: `D:\Projects\Kunpeng-agents\packages\playwright-adapter\package.json`

- [ ] Add a focused Vitest regression test for `query-params` prefill that expects `page.goto()` to receive a URL with default and dynamic search params.
- [ ] Add a selector-path regression test to preserve existing DOM-fill behavior.
- [ ] Change the package test script from `vitest run --passWithNoTests` to `vitest run`.
- [ ] Run the package test command and confirm the new query-params test fails for the current implementation.

### Task 3: Implement Query-Param Prefill Support

**Files:**
- Modify: `D:\Projects\Kunpeng-agents\packages\playwright-adapter\src\index.ts`

- [ ] Extend `PublishDraftInput` with `queryDefaults` and `queryParams`.
- [ ] Add a helper that resolves the final destination URL for `query-params` targets.
- [ ] Update `openDraft()` to navigate to the resolved URL and report the correct filled fields for selector and query-param strategies.
- [ ] Re-run `packages/playwright-adapter` tests until they pass.

### Task 4: Restore a Real Demo Entry Point

**Files:**
- Modify: `D:\Projects\Kunpeng-agents\package.json`
- Modify: `D:\Projects\Kunpeng-agents\DEMO.md`

- [ ] Add a root `dashboard:demo` script that runs the dashboard on port `3000`.
- [ ] Update `DEMO.md` so the documented command and URL exactly match the script.
- [ ] Keep the existing `dashboard:dev` and `dashboard:build` flows intact.

### Task 5: Verify the Full Repair

**Files:**
- No additional source files required

- [ ] Run `node "$HOME/.codex/get-shit-done/bin/gsd-tools.cjs" validate health`.
- [ ] Run `corepack pnpm --filter @kunpeng/playwright-adapter test`.
- [ ] Run `corepack pnpm typecheck`.
- [ ] Run `corepack pnpm build`.
- [ ] Run `corepack pnpm test`.
- [ ] Summarize remaining risks, if any, using fresh command output only.
