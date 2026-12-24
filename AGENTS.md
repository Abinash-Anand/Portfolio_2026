# Portfolio — Agent Instructions

Primary instruction file for AI coding agents in this repository.

**Since 2026-12-03 the website is being rebuilt as a schema-driven application** at the owner's explicit request. The
previous "protected stable baseline" contracts (frozen section components, fixed section order, hardcoded
composition) are **retired**. What is protected now is the schema-driven architecture itself and the visual identity.

## Locked baseline (2026-12-06)

The owner accepted the site as it is at tag **`baseline-2026-12-06`** and locked it: website, dashboard, API and
database schema. **Add on top; never remove or replace** what the baseline has without the owner's explicit approval
for that change. Read **`BASELINE.md`**. `tests/baseline-lock.test.mjs` (in `pnpm test`) fails if a block type, route,
page block, token, content field, API endpoint, dashboard screen or test is removed, or if an existing migration is
edited. Never rewrite `baseline/*.json` to make it pass.

## Active work

**2026-12-05: the owner asked for the original look back.** The public site's layout and styling are the pre-redesign
version (`35535e2`); see **`fixTaskList.md`**. Do not reintroduce the redesign's layouts (index hero, results row,
outcome rows, stack tiers, evidence list) without the owner's request. The case-study and event pages, media and the
dashboard from the redesign stay. `redesignTaskList.md` and `docs/redesign/` are kept as a record.

**2026-12-24: design task list** (`designTaskList.md`): approved mockups, one task each, kept in
`docs/design/mockups/`. The owner asked for DS1–DS3 to be built on 2026-12-24; they are done (CHANGELOG, baseline
2026-12-24). Build later tasks only when the owner asks.

**2026-12-05: dashboard workflow** (`dashboardTaskList.md`, done): tabbed editors without JSON boxes, Site content
grouped like the website, AI drafts over MCP with owner review. Agents only ever write drafts; keep it that way.

## Required reading before any code change

- `BASELINE.md` — the locked baseline and the additive-only rule.
- `SCHEMA_DRIVEN_ARCHITECTURE.md` — the architecture (layers, node contract, registry, actions, tokens, validation).
- `STABILITY_CONTRACT.md` — what must keep working and what every change must preserve.
- `CHANGE_PROTOCOL.md` — the workflow.
- `ARCHITECTURE.md` — current implementation notes (newest sections first in relevance; older sections describing the
  pre-schema app are historical).

`STABLE_BASELINE.md`, `MOTION_SYSTEM.md` and `REGRESSION_CHECKLIST.md` describe the pre-schema implementation. Use them
as reference for how existing visuals and motion behave, not as constraints on structure.

## Project map

- `config/` — `theme.json`, `site.json`, `pages/*.json`, `content.json`: the site bundle (source of truth until the
  dashboard API serves it).
- `src/schema/` — Zod schemas for every config and node type.
- `src/registry/` — component registry (type → component + props schema).
- `src/engine/` — `SchemaRenderer`, action dispatcher, router, theme injection.
- `src/blocks/`, `src/primitives/` — registered components (pure, props-only).
- `apps/api/` — NestJS API (dashboard, publishing; `src/agent/` is the MCP endpoint for AI drafts). `admin/` — owner-only
  dashboard. `docs/dashboard/AGENT_DRAFTS.md` — how the owner connects an AI agent that writes drafts.
- `scripts/` — build steps (bundle, share pages). `docker/`, `docker-compose.yml` — containers.

## Non-negotiable rules

1. **Schema-driven.** No authored copy, lists, navigation items or layouts inside components. Pages, routes, navbar
   and footer are JSON. New UI = a registered component with a Zod props schema, used from JSON.
2. **Design tokens.** Colours, typography, spacing, radii, shadows and motion timings come from `config/theme.json`
   via CSS variables. No raw values in components or stylesheets outside the token layer; JSON carries semantic
   tokens only (`variant`, `tone`, `padding`, `columns`, `motion`), never CSS.
3. **Declarative actions.** Interactions are `actions` on nodes, executed by the dispatcher.
4. **Validate everything** with the shared Zod schemas: at build, at publish and before render. Unknown/invalid nodes
   degrade safely (dev diagnostic, prod skip); the app never crashes on bad config.
5. **Source-agnostic UI.** Components must not know whether the bundle came from files or the API.
6. **Keep the look.** The editorial, monochrome, spacious visual identity stays unless the owner approves a change.
   Accessibility (keyboard, focus, contrast, reduced motion) is never traded away.
7. **No scroll hijacking, no competing animation loops.** Motion goes through the shared scene engine and motion tokens.
   The owner approved one exception on 2026-12-23: wheel inertia inside the shared engine (`STABILITY_CONTRACT.md` §4).

## Workflow

Read → inspect → plan (state affected layers and risks) → implement → run checks → verify in a browser → update
`CHANGELOG.md`. Checks: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm ux:check` (after build), and for API/dashboard
changes `pnpm test:api` and `pnpm test:e2e:dashboard`. Distinguish simulated browser input from physical-device
testing; never claim verification that did not happen.
