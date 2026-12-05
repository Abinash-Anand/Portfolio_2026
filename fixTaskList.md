# Fix task list: restore the original look

Owner request (2026-12-05, with a screen recording of the site before the redesign): the public website must look
exactly like it did before the redesign (`main` at `35535e2`, 4 Dec 2026). Everything that works now stays: the
dashboard, the API, video upload and playback, the case-study and event pages.

Reference: the owner's recording, and screenshots of `35535e2` built locally (`pnpm ux:sheets original` in a
worktree of that commit). "Matches" means a side-by-side screenshot comparison at 1440×900 and 390×844, every page.

| ID | Status | Task | Done when |
| --- | --- | --- | --- |
| X.1 | done | **Page layouts:** `config/pages/*.json` back to the original composition (home: editorial hero, projects, experience, stack, engineering, principles, education, services, contact; in-page page links); `config/site.json` original chrome, keeping the case-study and event overlays and routes | Home, about, projects, experience and contact list the original blocks in the original order |
| X.2 | done | **Blocks:** original Hero (editorial), ProjectList (sticky rows with drawings), StackWall (+ `stackLayout.ts`), EngineeringMatrix, Education (+ `educationMotion.ts`), SectionHeader, Principles, ServicesList, Contact, ExperienceTimeline, Section, Navbar | Each block renders as in the recording with today's content schema |
| X.3 | done | **Styles and tokens:** `src/index.css` and `config/theme.json` original values; keep only the rules and tokens the kept features need (case study, event page, preview, media) | Side-by-side screenshots match at both sizes |
| X.4 | done | **Live-snapshot safety:** the build fills theme tokens missing from an older published snapshot, so sizes never collapse again | Unit test with an older theme |
| X.5 | done | **Tests:** restore the original block tests, keep the tests of the kept features, drop tests of removed redesign blocks | tsc, unit, build, public e2e, API, dashboard e2e pass |
| X.6 | done | **Check and report:** original vs restored screenshot sheets for the owner; what the owner does after merge (redeploy API, publish once) | Owner has the sheets and the steps |

## Log

- 2026-12-05: list created from the owner's recording; original build captured as reference sheets.
- 2026-12-05: X.1–X.3 restored the original page layouts, blocks, stylesheet and theme values from `35535e2`; kept the
  case-study and event pages (routes, overlays, their CSS and tokens), media, the dashboard and the API. Deliberate
  differences: inactive text no longer fades below 4.5 : 1 (the same fix as RA.0), the last pipeline label and the
  principle statement fit at ≤ 400 / < 360 px, 70 px more space above *How I engineer* on `/about` (it overlapped),
  case-study titles fit on phones. The project rows have no hover preview (not part of the original; videos play on
  the case-study cover). Repository copy back to the original wording; migration 0014 reverses 0013 ("Work").
- 2026-12-05: X.4 the build uses only what the owner customised in the dashboard (`presentation.customized`, recorded
  by the API at publish); everything else is the release's `config/`, and a published theme gets missing tokens.
  Checked by building from the live snapshot (15:08 UTC) through a local stand-in API: the original layout renders.
- 2026-12-05: X.5/X.6 tsc, 104 unit, API 31, dashboard e2e 11, public e2e 84, build, `pnpm ux:check` (129.7 KB JS of
  130, 0 axe, 0 long tasks, layout guard clean; page lengths equal the original baseline: home 17.2 / 15.2).
  Original vs restored sheets sent to the owner. Headless Chromium only.
