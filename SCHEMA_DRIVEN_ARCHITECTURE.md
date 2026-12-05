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
| Design tokens | `config/theme.json` (default) or the dashboard's published `theme` document | Validated, then injected as CSS custom properties on `:root` (`--color-*`, `--font-*`, `--text-*`, `--space-*`, `--radius-*`, `--motion-*`) before first render. Stylesheets only reference variables. |
| Site schema | `config/site.json` (default) or the published `site` document | Routes (path, page, title and share-description templates, parameter sources, fallback, `overlay`, `visibleWhen`), `notFound` page, chrome nodes rendered around every page (`before`: progress, cursor, navbar; `after`: footer), analytics switches. |
| Page schemas | `config/pages/<page>.json` (default) or the published `page:<id>` documents | One component tree per page (nodes, below): `home`, `projects`, `experience`, `about`, `contact`, `events`, `not-found`. New pages are a code change (`config/presentation.ts`). |
| Content collections | `portfolio.json` (repository) or the dashboard's published content (schemaVersion 3) | Projects, experience, technologies (items have optional `daily`/`shipped`/`familiar` depth), disciplines, events, education, principles, services, person, contact, resume, pages copy, labels — the entities nodes bind to as `content.*`. Edited in the dashboard. |
| Component registry | `src/registry/componentRegistry.ts` | Finite map `type → { component, props (Zod), triggers, variants, children }`. |
| Renderer | `src/engine/SchemaRenderer.tsx` | Recursive; resolves `type`, binds data, validates props, checks triggers/variants, renders `children` in the node's scope. One error boundary per node. |
| Shell | `src/engine/SiteRenderer.tsx` | One router, one modal state, one scroll-scene engine; chrome + current page (the background page under an overlay route); document title from the route; on a page change: scroll to top, hash target or the Back/Forward position, focus the `<h1>`, announce the title in a polite live region. |
| Actions | `src/engine/actions.ts` | Declarative dispatcher: `navigate` (same-site paths only), `back`, `openModal`, `closeModal`, `track` (typed analytics), `openExternal` (https and mailto only), `scrollTo`. (`submitForm`/`fetchData` are added when the site has a form or live data; none exists yet.) |
| Router | `src/engine/router.ts` | History-API router over `site.routes`; parameters are resolved to entities (`$params.<as>`); unknown entities and malformed paths fall back; other unknown paths render `site.notFound`; overlay routes keep the page they were opened from (`background` in history state). |
| Bindings | `src/engine/bindings.ts` | Data paths and `{path}` templates; pure, shared with the build scripts. |
| Motion | `src/engine/motion.ts` | `style.motion` token → scene/layer/reveal wiring for the shared scroll engine. |

Older content documents without a depth render as `shipped`; the dashboard edits the field using the same shared
schema.

`theme`, `site` and `pages` are the **presentation**; with `content` they make one site bundle. The build writes
`src/app/generated/portfolio.json` and `src/app/generated/presentation.json` from the repository files or from the
dashboard's published snapshot — components never know which (`src/app/application/siteBundle.ts`; development with
fixture content reads `config/` directly so edits hot-reload).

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
- `visibleWhen` (optional) is a data path; the node renders only when it resolves to a non-empty value (used to hide
  the Field log while there are no events, §8.2). Routes take the same field.
- `hidden: true` (optional) keeps a node in the page but does not render it; the dashboard's Pages screen sets it.
- `$route.path` / `$route.page` (data root) is the page being rendered — the page behind an open overlay — used by the
  navbar and page links to mark the current page.
- `actions` are data. Components report triggers declared in the registry (`onItemOpen`, `onOpenStory`, `onClose`,
  `onEmailClick`…) with the item concerned; the dispatcher performs the effect. In action values, a bare path keeps its
  type (`"$index"` → 0) and `{path}` templates interpolate. A trigger whose actions include `navigate` also gives the
  component a real `href`, so in-app navigation stays a link (modified clicks open new tabs).
- Overlays are nodes (`detail_overlay`) that open while their bound subject exists: a route parameter (project case
  studies, URL-addressable) or a modal slot (`openModal`/`closeModal`).
- Unknown `type` or invalid props: a visible diagnostic box in development, nothing in production — never a crash.

## 3. Registry

Primitives: `section` (variants `projects`, `experience`, `stack`, `about`, `services`, `engineering`, `events`),
`detail_overlay` (focus stays inside while open; its scroll area is keyboard-focusable), `page_header`, `page_links`
(variant `footer`), `text_link`, `not_found`.
Blocks (props-driven): `hero`, `section_header`, `project_list`, `case_study`, `experience_timeline`,
`experience_story`, `stack_wall`, `principles`, `education`, `services_list`, `service_detail`, `contact`,
`engineering_matrix`, `events_list`.
Chrome (placed by `site.json`): `navbar`, `footer`, `scroll_progress`, `cursor`; `site.json` also places the project
overlay and the footer page links in `chrome.after`, so they work on every page.
`src/registry/registeredTypes.ts` lists the same type names as plain data for code that cannot load React (the API
validating page documents, the build); a test keeps the two equal. Generic layout primitives (`grid`, `text`…) are
still added only when a page needs them.

Adding a component = one registry entry (component + Zod props schema) + tests; pages can then use it.

## 4. Motion as tokens

`style.motion`: `"scene"` (the block's own scroll choreography via the shared scene engine), `"reveal"` (fade/slide
in once), `"none"`. The scene engine, reduced-motion handling and wheel behaviour remain one shared system; blocks
opt in through the token instead of hardcoded decisions in the page.

## 5. Validation

Zod schemas live in `src/schema/` (`theme.ts`, `node.ts`, `site.ts`, `presentation.ts`, `content.ts`,
`analytics.ts`) and are shared by the site, the build, the API and the dashboard:

- **Dashboard:** each form validates with the same schema as you type; errors show next to the field by path.
- **API:** every save validates the whole document (content, or the whole presentation with drafts, including the
  registered component types); publish validates everything again and freezes one snapshot whose hash covers content
  and presentation.
- **Build:** `scripts/build-content.ts` validates the content and the presentation (and the snapshot hash in api mode)
  before writing `src/app/generated/`; Vite's `design-tokens` plugin validates the theme it injects.
- **Render:** the app parses the presentation before rendering; each node's props are parsed before it renders.

Failure in the dashboard, API, build or publish is reported with the exact path; failure at runtime for a single node
degrades to the fallback above.

## 6. Rules (enforced by tests)

1. No authored text, lists or mock arrays in `.ts`/`.tsx` components; all copy comes from the bundle.
2. No raw colours, fonts or spacing in stylesheets except inside the generated token layer.
3. Components receive structured props only; no inline business callbacks — interactions go through actions.
4. Pages, routes, navbar and footer are data; adding a page needs no component change.
5. The same components render the bundle from local files or from the API.

## 7. Pages (designed 2026-12-03, task 0.3; built in tasks 3.1–3.3)

> **As built (2026-12-04).** Built as designed, with these differences:
> - Page copy lives under `content.pages` (`links`, `projects`, `experience`, `about`, `contact`, `events`, `notFound`).
> - The navbar takes a `pages` map in `site.json` (`{ "work": "/projects", … }`) instead of `{section, to}` pairs.
> - A "Pages" link row (`page_links`, variant `footer`) sits above the footer on every page, home included, so every
>   page is reachable on mobile.
> - The home sections have no "View all" links (`section_header` `more` was not built), which keeps home unchanged.
> - `/events` exists and is hidden through the route's `visibleWhen` while there are no events.
> - Back/Forward restore the scroll position read at `popstate`.

Owner decision: the home page stays the complete one-pager; separate pages exist **as well**, each reusing the same
blocks, so any section can be shared or read on its own. Case studies stay an overlay.

### 7.1 Routes

| Path | Page | Contents (nodes) | Title |
| --- | --- | --- | --- |
| `/` | `home` | unchanged (hero, work, experience, stack, about, services, contact) | `{name} · {role}` |
| `/projects` | `projects` | `page_header` + `project_list` (all visible projects) | `{pages.projects.title} — {name}` |
| `/projects/:slug` | *overlay route* | the project overlay over the page it was opened from | `{project title} — {name}` |
| `/experience` | `experience` | `page_header` + `experience_timeline` + experience overlay (+ events, task 4.2) | as above |
| `/about` | `about` | `page_header` + `principles` + "How I engineer" (task 4.1) + `education` + `stack_wall` | as above |
| `/contact` | `contact` | `page_header` + `services_list` + service overlay + `contact` | as above |
| `/events` | `events` | `page_header` + events list (task 4.2); route hidden while there are no events | as above |
| anything else | `not-found` | `page_header` (404 copy) + link home | `{pages.notFound.title} — {name}` |

Each route in `site.json` gains `description` (a template, used for share tags). `site.notFound` names the not-found
page. All page copy (headings, intros, 404 text) lives in content under a new `pages` key, so it is dashboard-editable
(addition to content model v2, `lowLevelArchitecture.md` §20).

### 7.2 Overlay routes

The project overlay moves from the home page into the site chrome (`site.json` → `chrome.after`), so it can open over
any page. A route may be marked `"overlay": true`: it renders the **background** page instead of its own:

- Opened in-app, the router stores the current path as `background` in the history entry; the page behind the overlay
  does not change, and Close/Escape/Back return to it (today's behaviour, now on every page).
- Loaded directly, the background is the route's `fallback` (`/`), and closing replaces the URL with it and focuses the
  project's link there (today's behaviour).

### 7.3 Navigation

- Navbar and footer items are data in `site.json`: `{ section, to }` pairs, labels from content
  (`navigation.links`). On the home page an item scrolls to its section (`#work`, as today, with the active-section
  underline); on every other page it links to `to` (`/projects` …) and is underlined when it is the current route.
- The wordmark links to `/` (or `#top` when already home). "Contact" behaves like any item.
- Below 800 px the primary links stay hidden as today; the home page reaches every page through its sections, and each
  page header carries a short row of links to the other pages (`page_links` primitive), so nothing is unreachable.
- Home sections gain an optional "View all" link to their page (`section_header` prop `more`), shown only where the
  page adds something (projects, experience).

### 7.4 Route change behaviour

- New page: scroll to top (or to the hash target), move focus to the page's `<h1>` (`tabindex="-1"`), announce the
  new title through one polite live region in the shell, set `document.title`.
- Back/Forward: restore the scroll position saved in that history entry (`history.scrollRestoration = "manual"`).
- The scroll-scene engine already rescans on DOM changes; the shell additionally resets scene progress on route change.
- Analytics: Vercel Analytics records history-API navigations itself; no new events.
- Modified clicks on internal links keep native behaviour (the dispatcher's `link()`); every internal link is an
  `<a href>`.

### 7.5 New registry entries

| Type | Purpose | Props |
| --- | --- | --- |
| `page_header` | The page's `<h1>` with eyebrow and intro, section-header typography at page scale | `eyebrow`, `title`, `intro?` |
| `page_links` | Row of links to the other pages (mobile reachability, page ends) | `items: {label, to}[]`, `current` |
| `text_link` | A single "View all →" style link | `label`, `to` |
| `not_found` | 404 message with a link home | `message`, `homeLabel` |

All styles use tokens; none adds colours or type sizes beyond `config/theme.json`.

### 7.6 Build and hosting

- `scripts/share-pages.ts` writes one HTML entry per static route (`/projects/index.html`, `/about/index.html`, …),
  per project, and `404.html`, each with its own title, description, canonical and share card.
- `vercel.json`: no rewrites are needed for static routes (their HTML exists); `/projects/:slug` keeps its files;
  unknown paths get Vercel's 404 with `404.html`.
- nginx: `try_files $uri $uri/index.html =404;` and `error_page 404 /404.html;` for the site locations.

## 8. New sections (designed 2026-12-03, task 0.4; built in tasks 4.1–4.2)

> **As built (2026-12-04).** Built as designed, with these differences:
> - Home order: Hero → Work → Experience → Field log (only with events) → Stack → How I engineer → About → Services →
>   Contact.
> - The new section headings have no number (`index` is optional), so the existing numbering is unchanged.
> - The evidence label is a shared style (`.evidence-label`), not a registry component.
> - The matrix's detail line is desktop-only; on mobile each list line carries its own evidence label.
> - The Field log has no navbar item, because navigation items are sections. `/events` can be added to `pages.links`
>   in the dashboard.

Both sections use the existing identity only: Inter, the current type scale and tokens, hairline rules, light paper
ground, no new colours, cards, shadows or radii. Choices made against generic defaults: no numbered markers where the
content is not a sequence (disciplines get none; events are marked by their date); one memorable element (the evidence
matrix) and quiet everything else; no new scroll animation beyond the existing section-header scene.

### 8.1 "How I engineer" (`engineering_matrix` block)

**Job:** show in one glance that the work spans every layer of software engineering, and let a reader jump straight to
the proof.

**Desktop (≥ 801 px):** a real `<table>`: one row per discipline, one column per visible project.

```
How I engineer                                                   (section_header: eyebrow, title, note)
Every layer, with evidence.

                        SynthGraph   ParkRabbit   Eber App   FounderX
Frontend engineering        ■            □            ■
Backend engineering         ■            ■                       ■
Testing                     ■                         □
Software design             ■            ■
Architecture                ■                                    ■
System design                            ■            ■
DevOps                      □                                    ■
──────────────────────────────────────────────────────────────────────────
Testing · SynthGraph — 230 automated tests run on every change.   Verified
```

- Row header: the discipline's label at the stack-tile name size; its one-line summary appears in the detail line when
  the row is focused/hovered.
- Cell: a hairline square. **Filled** = a highlight tagged with that discipline exists for that project (its evidence
  level is shown in the detail line); **outlined** = the project is tagged with the discipline but has no written
  evidence yet; empty = not tagged. A two-item legend sits under the table in the small label style.
- Each marked cell is a link to the project's case study (`/projects/<slug>`, the overlay). Hover or focus updates the
  single detail line below the table ("Testing · SynthGraph — 230 automated tests run on every change." + evidence
  label): motion answers the reader's action, and nothing moves on its own.
- Row and column of the active cell are underlined with the hairline (`currentColor`), the rest dims to the existing
  muted tone, mirroring the stack wall's category emphasis.

**Mobile (≤ 800 px):** the table is replaced by a list (the table is `display: none`, so assistive technology reads
one structure): per discipline, its label and summary, then its evidence lines as links ("SynthGraph — 230 automated
tests …"), with the evidence label at the end of each line.

**Accessibility:** `<table>` with `<caption>` (visually hidden), `<th scope="col">` project names, `<th scope="row">`
disciplines; each marked cell link has an `aria-label` with project, discipline, evidence and level; the detail line is
`aria-live="polite"`. Keyboard: Tab moves through marked cells in reading order. Reduced motion: no change needed.

**Data:** `content.disciplines`, `content.projects` (their `disciplines` tags and `highlights`). Content model v2
(`lowLevelArchitecture.md` §20) gains one optional field: a highlight object may name its `discipline`, so evidence
lands in the right cell.

### 8.2 Events / Field Log (`events_list` block)

**Job:** show work done in public and under time pressure (hackathons, talks, competitions) as dated proof.

```
Field log                                                         (section_header)
Built in public, against the clock.

MAR 2026   HackStuttgart 2026 — Stuttgart                          Hackathon
           Realtime parking map with a team of four.
           1st place                                               Verified   → ParkRabbit
──────────────────────────────────────────────────────────────────────────────
NOV 2025   Angular Meetup Stuttgart                                Talk
           "Signals in production"
```

- A ruled list in the project-row grid (date column where the project index sits, title + place, kind at the right in
  the small label style). Second line: what was built or presented. Third line (when present): outcome with its
  evidence label, and a link to the related project's case study.
- Newest first. Home shows the latest three with a "View all events" link (`text_link`) to `/events`; the page lists
  all, with the year shown once per year group in the date column (dates are a real sequence, so they are the marker).
- The row is not itself a button; only the explicit links are interactive (no hover-reveal of essential content).
- **Hidden when empty:** the block renders nothing without events, and its section and navbar item are removed through
  a generic node field `visibleWhen: <data path>` (renders the node only when the path resolves to a non-empty value).
  No public empty state; the dashboard shows the "Add your first event" prompt instead.

### 8.3 Evidence label (`evidence_label`, shared)

A hairline-boxed small label in the existing tracked label style. Text comes from `content.labels.evidence`:
`verified` → "Verified", `author_reported` → "Self-reported", `prototype` → "Prototype". No colour coding; the
words carry the meaning.

### 8.4 Placement

- Home: Hero → Work → Experience → **Field log** (when events exist) → Stack → **How I engineer** → About → Services →
  Contact.
- `/about`: principles, **How I engineer**, education, stack. `/events`: the full Field log.
- New content keys: `sections.engineering`, `sections.events` (section headings), `labels.evidence`,
  `labels.allEvents`, `labels.legendEvidence`, `labels.legendTagged`.

### 8.5 Copy (defaults, editable in the dashboard)

| Place | Copy |
| --- | --- |
| How I engineer heading | eyebrow "How I engineer" · title "Every layer, with evidence." · note "Each mark opens the project where the work happened." |
| Legend | "Written evidence" · "Worked on, evidence to come" |
| Field log heading | eyebrow "Field log" · title "Built in public, against the clock." · note "Hackathons, talks and competitions." |
| Link | "View all events" |

## 9. Presentation documents and the dashboard (built 2026-12-04, tasks 5.1–5.4)

- **API documents.** The API stores `theme`, `site` and `page:<id>` as draft/published documents (table `documents`,
  `/admin/documents/:key`). A document with no row is the repository's `config/` default (`config/presentation.ts`).
- **Validation and publish.** Saves validate the whole presentation. Publish promotes drafts and puts `presentation`
  in the snapshot; the build renders it.
- **Forms.** The dashboard edits content through declarative form specs (`admin/forms/`), validated with the shared
  schemas; raw JSON stays behind "Advanced".
- **Design and Pages screens.** The Design screen edits theme tokens, with contrast warnings. The Pages screen reorders
  each page's top-level sections and shows or hides them (`hidden`).
- **Preview.** `admin/preview.html` renders draft content with the draft presentation.
