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
| Site schema | `config/site.json` | Routes, navbar, footer, page metadata, shared UI labels. |
| Page schemas | `config/pages/<page>.json` | One component tree per page (nodes, below). |
| Content collections | `config/content.json` | Projects, experience, technologies, education, principles, services, person, contact — entities that page nodes bind to. |
| Component registry | `src/registry/componentRegistry.ts` | Finite, typed map `type → component`; each entry also declares its Zod props schema. |
| Renderer | `src/engine/SchemaRenderer.tsx` | Recursive; resolves `type` from the registry, binds data, validates props, renders `children`. |
| Actions | `src/engine/actions.ts` | Declarative dispatcher (`navigate`, `openExternal`, `mailto`, `scrollTo`, `track`, `openModal`, `closeModal`). |
| Router | `src/engine/router.ts` | History-API router over `site.routes`; path params available to bindings. |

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
  "bind": { "projects": "content.projects", "project": "content.projects[slug=$params.slug]" },
  "actions": [{ "trigger": "onClick", "type": "navigate", "target": "/projects/{slug}" }],
  "children": []
}
```

- `layout` and `style` accept **only** enumerated semantic tokens (Zod enums). No raw CSS, no `style` objects, no
  class names in JSON.
- `bind` maps prop names to data paths (`content.*`, `site.*`, `$params.*`, `$item.*`), resolved by the renderer
  before props validation. Collections stay single-sourced; pages reference them.
- `actions` are data. Components expose triggers (`onClick`, `onItemClick`, `onSubmit`); the dispatcher performs the
  effect. Templates like `{slug}` are filled from the triggering item.
- Unknown `type` or invalid props: a visible diagnostic box in development, nothing in production — never a crash.

## 3. Registry (initial)

Primitives: `section`, `grid`, `heading`, `text`, `cta_button`, `link_list`, `stat_badge`, `spacer`.
Blocks (the existing editorial designs, now props-driven): `hero`, `section_header`, `project_list`, `case_study`,
`experience_timeline`, `stack_wall`, `principles`, `education`, `services_list`, `contact`.
Chrome (rendered by the shell from `site.json`): `navbar`, `footer`, `scroll_progress`, `cursor`.

Adding a component = one registry entry (component + Zod props schema) + tests; pages can then use it.

## 4. Motion as tokens

`style.motion`: `"scene"` (the block's own scroll choreography via the shared scene engine), `"reveal"` (fade/slide
in once), `"none"`. The scene engine, reduced-motion handling and wheel behaviour remain one shared system; blocks
opt in through the token instead of hardcoded decisions in the page.

## 5. Validation

Zod schemas live in `src/schema/` and are shared by the site, the build, the dashboard and the API. Every config is
parsed before render (and before publish); TypeScript types are inferred from the schemas. Failure in the build or
publish is fatal with the exact path; failure at runtime for a single node degrades to the fallback above.

## 6. Rules (enforced by tests)

1. No authored text, lists or mock arrays in `.ts`/`.tsx` components; all copy comes from the bundle.
2. No raw colours, fonts or spacing in stylesheets except inside the generated token layer.
3. Components receive structured props only; no inline business callbacks — interactions go through actions.
4. Pages, routes, navbar and footer are data; adding a page needs no component change.
5. The same components render the bundle from local files or from the API.
