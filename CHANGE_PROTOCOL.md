# Change Protocol

Revised 2026-12-03 for the schema-driven architecture. Mandatory for implementation work on the website, the API and
the dashboard. Documentation-only requests authorize documentation changes only.

## 1. Read

`AGENTS.md`, `SCHEMA_DRIVEN_ARCHITECTURE.md`, `STABILITY_CONTRACT.md`, the relevant sections of `ARCHITECTURE.md`.
For motion work also `MOTION_SYSTEM.md` (implementation reference). If a required document is missing, stop and ask.

## 2. Classify the change

Decide which layer the request belongs to — and change only that layer when possible:

| Request | Layer | Typical change |
| --- | --- | --- |
| Copy, list items, a project | Content | `config/content.json` (or the dashboard) |
| Page composition, new page, nav/footer | Schema | `config/pages/*.json`, `config/site.json` |
| Colour, type, spacing, timing | Tokens | `config/theme.json` |
| A new kind of UI | Registry | new component + Zod props schema + registry entry + tests, then use it from JSON |
| New interaction effect | Engine | new action type in the dispatcher + schema + tests |
| Rendering, routing, validation | Engine | `src/engine/`, `src/schema/` |

A content or schema request MUST NOT be solved by editing a component.

## 3. Inspect and plan

Inspect the owning code and its consumers. State before coding: affected layers and files, what must stay unchanged,
regression risks (visual, interaction, motion, a11y, performance), and how you will verify. Changes that alter the
visual identity or remove a feature need owner approval first.

## 4. Implement

- Smallest coherent change; no unrelated refactors or formatting sweeps.
- Schemas first: extend the Zod schema, then the component, then the JSON.
- No raw style values; add a token when a genuinely new value is needed.
- Clean up listeners, observers and scheduled work (StrictMode remounts, route changes).

## 5. Verify

Run `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`; for API/dashboard changes also
`pnpm test:api` and `pnpm test:e2e:dashboard`. Verify affected routes in a real browser at desktop and mobile widths,
including keyboard and reduced motion. For visual migrations compare screenshots against the previous build. Mark
each check passed, failed, or not performed with a reason; distinguish simulated from physical input.

## 6. Document

Update `CHANGELOG.md` (what, why, affected layers, verification, gaps). Update `SCHEMA_DRIVEN_ARCHITECTURE.md` when the
node contract, registry, actions or token set changes, and `ARCHITECTURE.md` for implementation notes.
