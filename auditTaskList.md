# Website audit task list (2026-12-31)

Source: the owner's audit "abinashanand.de website audit" (PDF, 31 Dec 2026). Each finding was re-checked on the live
site on 2026-12-31 before it went on this list. One extra finding: every page also carries
`<meta name="robots" content="noindex, nofollow">`, so fixing robots.txt alone would not have unblocked Google.

Loop for each task: build → narrow test → full checks → browser check → tick here.

## A. Code (done in this branch)

| # | Audit item | What changes | State |
|---|---|---|---|
| A1 | Fix 1: robots.txt blocks all crawlers | The leftover Figma setting `robots.index: false` (`.figma/make/site.json`) wrote `Disallow: /` and a `noindex` tag on every page. Turned on; the build writes `robots.txt` with `Allow: /` and the sitemap address. Dashboard (`/admin`) keeps its `noindex` header. | done |
| A2 | Sitemap returns the homepage | The build writes `sitemap.xml` from the pages it already writes (home, projects, each visible case study, experience, about, contact, events, legal pages). | done |
| A3 | Soft 404 (wrong addresses return the homepage, status 200) | `vercel.json`: unknown addresses get `404.html` with status 404. Known case-study and event pages keep working. | done; check on the Vercel preview |
| A4 | No structured data | A `Person` JSON-LD block on the home page (name, job title, location, links), from content. | done |
| A5 | A11y: no skip link (2.4.1) | "Skip to content" link, visible on focus, label from content. | done |
| A6 | A11y: logo and "Back to top" 19 px tall (2.5.8) | Padding to reach at least 24 px. | done |
| A7 | A11y: 14 identical "Open the case study" links (2.4.4) | Each link's accessible name names the project ("Open the case study: SynthGraph"); visible text unchanged. | done |
| A8 | A11y: "01" in Products fails contrast (1.4.3) | Darker token for that number. | done |
| A9 | Fix 3: say what role you want, on the first screen | New optional content `contact.facts` (label + value, up to 6: role type, hours, start date, location, languages). Shown on the hero's first screen (phone too) and in Contact. Dashboard fields. | done; **content needed** |
| A10 | Fix 2: Download CV (PDF) | The button already exists (hero, footer) and shows once a CV is uploaded. Added to Contact as well. | done; **CV upload needed** |
| A11 | Fix 5: Impressum and privacy page | New optional content `pages.impressum` and `pages.privacy` (heading + text sections). Pages `/impressum` and `/privacy` and footer links appear only when filled in. | done; **content and legal check needed** |

## B. Owner (only you can do these)

| # | Item | What to do |
|---|---|---|
| B1 | Role facts (A9) | Dashboard → Site content → Contact → Facts: role type (working student / internship), hours per week, start date, location, English and German levels. |
| B2 | CV (A10) | Dashboard → Site content → Resume: upload the PDF. |
| B3 | Impressum and privacy (A11) | Decide whether you need them (a legal question; this is not legal advice), then fill them in under Dashboard → Site content → Pages. |
| B4 | Google Search Console | After the merge and deploy: add the domain, verify it, submit `https://abinashanand.de/sitemap.xml`, request indexing. |
| B5 | Fix 4: interview-proof claims | Shorten "Every layer, AI included" (25+ technologies) to what you can defend in depth; check each "Proven in" and "My role" line. Content only, in the dashboard. |
| B6 | Headline and slogans | Consider a headline that states your level ("M.Sc. student in Stuttgart building full-stack AI products") and replacing "Let's build something useful" / "Built with restraint. Shipped with intent." with facts. Content only. |

## C. Later (needs your OK first: changes the look or is large)

| # | Item | Why it waits |
|---|---|---|
| C1 | Phones: roles and products as stacked cards instead of carousels | Changes the locked layout. |
| C2 | Shorter homepage (move capability essays and education to About) | Changes the locked page structure. |
| C3 | German version of key sections | Large; needs translated content. |
| C4 | Pre-rendered HTML for crawlers other than Google | Large; Google already renders the site. |
| C5 | Lighthouse small wins (render-blocking CSS, image sizes) | Score is already 100. |
