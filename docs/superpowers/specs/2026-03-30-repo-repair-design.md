# Repo Repair Design

**Date:** 2026-03-30

## Goal

Stabilize the project in three areas that are currently causing drift or incomplete behavior:

1. Restore `.planning` so core GSD skills can understand the project again.
2. Complete the browser publish prefill path for query-parameter targets and protect it with tests.
3. Make the documented dashboard demo command match an actual runnable entrypoint.

## Scope

### In Scope

- Add the missing `.planning/config.json` and `.planning/STATE.md`.
- Align `.planning/PROJECT.md`, `.planning/ROADMAP.md`, and phase directories so health checks can resolve the milestone.
- Add regression tests for `packages/playwright-adapter`.
- Implement query-parameter prefill URL generation in `PlaywrightPublishAdapter`.
- Add a concrete `dashboard:demo` script and update demo documentation to use it.

### Out of Scope

- Large-scale product repositioning across every document in the repo.
- Converting all existing historical planning notes into full GSD phase artifacts.
- Adding full end-to-end browser UAT across the whole repository.
- Reverting or reshaping unrelated uncommitted user changes.

## Approach

### 1. GSD Repair

Treat the current flat `.planning` notes as legacy context, but make the active GSD surface valid by:

- rewriting `PROJECT.md` into the section structure expected by health checks,
- rewriting `ROADMAP.md` into four milestone phases that match the current repo,
- creating matching phase directories,
- generating `STATE.md` and `config.json` with the GSD tooling.

This keeps the repair minimal while making future GSD commands trustworthy again.

### 2. Query-Param Prefill

`PlaywrightPublishAdapter` currently supports selector-based filling, but query-parameter targets only open a URL without constructing one. The adapter will be extended to build the destination URL when `prefillStrategy === "query-params"` using explicit `queryParams` and optional `queryDefaults` supplied on input.

This keeps the adapter self-contained and avoids coupling it to the larger publish-target registry.

### 3. Demo Alignment

Instead of changing docs to match a missing command, add the missing command. The root workspace will expose `dashboard:demo` on port `3000`, and `DEMO.md` will be updated to use the exact working flow.

## Risks

- `.planning` edits could accidentally erase intent from earlier ideation notes. To avoid that, this repair updates the active files and leaves unrelated planning notes untouched.
- `playwright-adapter` behavior changes need test-first coverage because the package currently has no tests.
- The repo is already dirty, so edits must stay tightly scoped to the files touched by this repair.

## Success Criteria

- `node "$HOME/.codex/get-shit-done/bin/gsd-tools.cjs" validate health` reports healthy or materially improved with no missing-state/config errors.
- `packages/playwright-adapter` has passing tests that prove query-parameter prefill URL construction.
- `corepack pnpm dashboard:demo` is a valid command and `DEMO.md` matches it.
- Full repo `typecheck`, `build`, and `test` still pass after the repair.
