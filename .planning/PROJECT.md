# Kunpeng

## What This Is

Kunpeng is an artifact-first multi-agent runtime prototype with:

- form transitions across `Kun -> Peng -> Roost`
- governance gates and replayable runs
- external claw / bridge integration surfaces
- a publish-oriented dashboard and demo surface
- an optional MCP optimization plugin for claw-style runtimes

The repository is not just an optimizer plugin anymore. The active milestone should track the runtime kernel, integration surfaces, publish flow, and release hardening as one coherent project.

## Core Value

Kunpeng aims to make multi-agent coordination:

- visible, so users can see when and why the system changes form
- governed, so review authority stays explicit even when coordination emerges
- replayable, so artifacts, events, and approval paths can be inspected after the run
- adaptable, so external runtimes can connect through shared capability contracts

## Requirements

### Functional Requirements

1. Provide a replayable runtime kernel with artifact, event, and gate handling.
2. Support dynamic coordination signals and distributed control surfaces.
3. Support publish-target flows, manual approval, and replay inspection.
4. Expose a runnable dashboard/demo entrypoint for showcasing the system.
5. Keep the MCP optimization plugin working as an optional integration surface.

### Quality Requirements

1. Core workspace commands must pass: `typecheck`, `build`, and `test`.
2. `.planning` must remain healthy enough for GSD workflow navigation.
3. Documentation and runnable commands must stay aligned.
4. Behavior changes in publish flows must be covered by automated tests.

## Non-Goals

- Building a full commercial SaaS product shell
- Supporting every external runtime or provider in this milestone
- Converting all legacy planning notes into full historical GSD artifacts
- Solving every product-positioning question in one planning pass

## Success Criteria

- GSD health checks can discover project state without missing core files.
- The repo retains a clean runnable path for demo and verification.
- Publish prefill paths behave consistently for both selector and query-param targets.
- The roadmap reflects the current repository surface instead of an outdated plugin-only concept.
