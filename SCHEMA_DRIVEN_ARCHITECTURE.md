# Schema-Driven Architecture

Status: **adopted 2026-12-03** by the owner ("we are redesigning the entire application"). This document is the
primary technical specification for the website; `AGENTS.md` and `STABILITY_CONTRACT.md` enforce it. It supersedes the
section-by-section hardcoded composition described in older parts of `ARCHITECTURE.md`.

Owner decisions: keep the current visual identity (editorial, monochrome, Inter, hairlines) and rebuild the
architecture underneath it; multi-page site defined in JSON; motion kept, expressed as semantic tokens; runtime
validation with **Zod**.

## 1. Layers

| Layer | Source | Runtime |
| --- | --- | --- |
| Design tokens | `config/theme.json` | Validated, then injected as CSS custom properties on `:root` (`--color-*`, `--font-*`, `--text-*`, `--space-*`, `--radius-*`, `--motion-*`) before first render. Stylesheets only reference variables. |
| Site schema | `config/site.json` | Routes (path, page, title template, parameter sources, fallback), chrome nodes rendered around every page (`before`: progress, cursor, navbar; `after`: footer), analytics switches. |
| Page schemas | `config/pages/<page>.json` | One component tree per page (nodes, below). |
| Content collections | `portfolio.json` (→ `content.json` in M5) | Projects, experience, technologies, education, principles, services, person, contact, labels — the entities nodes bind to as `content.*`. Edited in the dashboard. |
| Component registry | `src/registry/componentRegistry.ts` | Finite map `type → { component, props (Zod), triggers, variants, children }`. |
| Renderer | `src/engine/SchemaRenderer.tsx` | Recursive; resolves `type`, binds data, validates props, checks triggers/variants, renders `children` in the node's scope. One error boundary per node. |
| Shell | `src/engine/SiteRenderer.tsx` | One router, one modal state, one scroll-scene engine; chrome + current page; document title from the route. |
| Actions | `src/engine/actions.ts` | Declarative dispatcher: `navigate`, `back`, `openModal`, `closeModal`, `track` (typed analytics), `openExternal`, `scrollTo`. (`submitForm`/`fetchData` are added when the site has a form or live data; none exists yet.) |
| Router | `src/engine/router.ts` | History-API router over `site.routes`; parameters are resolved to entities (`$params.<as>`); unknown entities and malformed paths fall back. |
| Bindings | `src/engine/bindings.ts` | Data paths and `{path}` templates; pure, shared with the build scripts. |
| Motion | `src/engine/motion.ts` | `style.motion` token → scene/layer/reveal wiring for the shared scroll engine. |

The whole set (`theme`, `site`, `pages`, `content`) is one **site bundle**. The build writes it to
`src/app/generated/` from the repository files or, unchanged, from the dashboard API — components never know which.

## 2. Node contract

```json
{
  "id": "unique-node-id",
  "type": "registered_component_key",
  "layout": { "span": 6, "gap": "md", "align": "center", "columns": 2 },
  "style": { "variant": "elevated", "tone": "dark", "padding": "lg", "motion": "scene" },
  "props": { "title": "…", "items": [] },
  "bind": { "projects": "content.projects", "...": "content.sections.projects", "$item": "$params.project" },
  "actions": [{ "trigger": "onItemOpen", "type": "navigate", "to": "/projects/{$item.metadata.slug}", "overlay": true }],
  "children": []
}
```

- `layout` and `style` accept **only** enumerated semantic tokens (Zod enums). No raw CSS, no `style` objects, no
  class names in JSON.
- `bind` maps prop names to data paths (`content.*`, `site.*`, `$params.*`, `$item`, `$index`, `$modal.<id>`), with
  collection filters such as `content.projects[metadata.slug=$params.slug]`. `"..."` spreads an object into the props;
  `"$item"` sets the item this node's children see. Bindings resolve before props validation. Collections stay
  single-sourced; pages reference them.
- `actions` are data. Components report triggers declared in the registry (`onItemOpen`, `onOpenStory`, `onClose`,
  `onEmailClick`…) with the item concerned; the dispatcher performs the effect. In action values, a bare path keeps its
  type (`"$index"` → 0) and `{path}` templates interpolate. A trigger whose actions include `navigate` also gives the
  component a real `href`, so in-app navigation stays a link (modified clicks open new tabs).
- Overlays are nodes (`detail_overlay`) that open while their bound subject exists: a route parameter (project case
  studies, URL-addressable) or a modal slot (`openModal`/`closeModal`).
- Unknown `type` or invalid props: a visible diagnostic box in development, nothing in production — never a crash.

## 3. Registry (initial)

Primitives: `section` (variants `projects`, `experience`, `stack`, `about`, `services`), `detail_overlay`.
Blocks (the existing editorial designs, now props-driven): `hero`, `section_header`, `project_list`, `case_study`,
`experience_timeline`, `experience_story`, `stack_wall`, `principles`, `education`, `services_list`,
`service_detail`, `contact`.
Chrome (placed by `site.json`): `navbar`, `footer`, `scroll_progress`, `cursor`.
Generic layout primitives (`grid`, `heading`, `text`, `cta_button`, `spacer`…) are added with the first page that
needs them (M3), not speculatively.

Adding a component = one registry entry (component + Zod props schema) + tests; pages can then use it.

## 4. Motion as tokens

`style.motion`: `"scene"` (the block's own scroll choreography via the shared scene engine), `"reveal"` (fade/slide
in once), `"none"`. The scene engine, reduced-motion handling and wheel behaviour remain one shared system; blocks
opt in through the token instead of hardcoded decisions in the page.

## 5. Validation

Zod schemas live in `src/schema/` (`theme.ts`, `node.ts`, `site.ts`, `analytics.ts`) and are shared by the site, the
build and (M4) the API. The build validates theme and site/pages (Vite plugins `design-tokens` and `site-schema`);
the app parses the bundle before rendering; `tests/schema-engine.test.mjs` also checks every node against the
registry. Failure in the build or publish is fatal with the exact path; failure at runtime for a single node degrades
to the fallback above. Content entities are validated by the content contract (`portfolioContract.ts`, ported to Zod
in M5); component prop schemas check structure and catch mis-bound paths.

## 6. Rules (enforced by tests)

1. No authored text, lists or mock arrays in `.ts`/`.tsx` components; all copy comes from the bundle.
2. No raw colours, fonts or spacing in stylesheets except inside the generated token layer.
3. Components receive structured props only; no inline business callbacks — interactions go through actions.
4. Pages, routes, navbar and footer are data; adding a page needs no component change.
5. The same components render the bundle from local files or from the API.
