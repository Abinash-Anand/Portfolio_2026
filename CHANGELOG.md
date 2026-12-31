# Changelog

## Stable Baseline

- Date: 2026-10-01
- Status: Stable
- Description: Current known-good portfolio implementation established as the baseline.
- Notes: Existing interactions, motion, responsive behavior and accessibility behavior are protected.
- Reference: `STABLE_BASELINE.md` records the inspected implementation, baseline commit, and known limitations. This entry establishes the engineering record; it does not claim new browser validation or implementation changes.

## [Date] — [Change Name]

This is a reusable entry template, not a completed change. Copy it for each meaningful change, replace the placeholders, and append the completed entry after the preceding historical entry in chronological order. Use ISO dates (`YYYY-MM-DD`); keep same-day entries in execution order. Use “None” for categories with no applicable changes.

### Added

- [New functionality, content, or infrastructure; identify affected systems.]

### Changed

- [Intentional behavior or architectural changes, their reasons, and any explicit protected-system approval.]

### Fixed

- [Defect or regression, observed impact, root cause, and correction.]

### Preserved

- [Existing interactions, motion, layouts, accessibility behavior, and system contracts kept intact.]

### Regression Testing

- [Relevant `REGRESSION_CHECKLIST.md` checks, environments/input methods, commands, and actual results. Distinguish physical-device tests from simulation; disclose failures and unperformed verification.]

### Notes

- [Dependencies, technical trade-offs, known limitations, unresolved regressions, and related documentation or commit references.]

## Recording Rules

- Record meaningful feature changes.
- Record changes to motion systems, architecture, and protected systems, including authorized replacements and their regression risks.
- Record regressions and their fixes. If a regression remains unresolved, state that explicitly; do not present incomplete work as verified completion.
- Do not fill the changelog with trivial typo fixes unless they matter technically.
- Record what actually changed and what was actually tested; do not invent history, approvals, metrics, or successful validation.
- Keep completed entries chronological and preserve their original context. Do not rewrite historical entries to make the project look cleaner; append a dated correction or follow-up when necessary.
- Follow `CHANGE_PROTOCOL.md` and update relevant technical documentation for significant architecture or motion changes. The reusable template may be copied/adapted; it is not a historical event.

## 2026-10-01 — Documentation Consistency Audit

### Added

- Explicit About/education and contact/footer regression checks, including the local interest-strip scroll, actual email/social destinations, and keyboard/touch activation. No new files were created.

### Changed

- Clarified supporting-document roles in `AGENTS.md` and distinguished completed reveal state from independent scene-driven opacity in the baseline, contract, architecture, motion reference, and checklist.
- Clarified that 2026-10-01 is the engineering baseline record date; the original acceptance/restoration date remains unconfirmed if different.

### Fixed

- Corrected documentation that implied hero-art opacity followed its configured scene keyframes; documented the normal-motion CSS opacity overrides for hero grid/art, contact grid, and project backdrop.
- Removed ambiguity in the baseline's overlapping motion-strength ranges and expanded missing link/section coverage. No website defect or implementation was changed.

### Preserved

- All website source, assets, dependencies, configuration, existing interactions, and motion behavior. The original Stable Baseline changelog entry and recorded baseline commit remain unchanged.
- Baseline metadata confirmed from source: package version `1.0.0`; implementation reference `170a6f8e01eec690b91134dec37c8ee1374e8e43`. This is an append-only clarification, not a new release/tag or assertion of additional browser validation.

### Regression Testing

- Reviewed all nine documentation files against each other and the relevant implementation; checked required references and documentation-only scope.
- Compared tracked website source/configuration with the recorded baseline commit: no differences. Checked documentation whitespace and diffs.
- No browser, physical-input, build, or runtime regression tests were performed for this documentation-only audit; existing unverified behavior remains unverified.

### Notes

- Corrected `AGENTS.md`, `STABLE_BASELINE.md`, `STABILITY_CONTRACT.md`, `ARCHITECTURE.md`, `MOTION_SYSTEM.md`, and `REGRESSION_CHECKLIST.md`; appended this entry to `CHANGELOG.md`. `CHANGE_PROTOCOL.md` and `FEATURE_REQUEST_TEMPLATE.md` were reviewed and required no corrections.
- Absence of backdrop dismissal, a separate hero orbit, image assets, email magnetic tracking, complete dialog focus containment, and reduced-motion desktop-cursor disabling remains accurately identified rather than treated as implemented functionality.

## 2026-10-01 — Self-hosted Inter and Portfolio Favicons

### Added

- The exact Inter WOFF2 files served by the previous Google Fonts stylesheet, retaining its seven Unicode subsets and existing 400/500/600 weights, with the SIL Open Font License in `public/fonts/`.
- A minimal monochrome node-circle favicon based on the existing hero geometry: `public/favicon.svg` and a matching `public/favicon.ico` containing 16/32/48 px PNG images. Explicit HTML icon links respect Vite's deployment base.

### Changed

- Replaced only the external Google Fonts import with local `@font-face` declarations. Font family, intended weights, display strategy, and all CSS from `:root` onward are unchanged.
- Updated the architecture reference and relevant regression checks to describe local font loading and favicon verification. The historical baseline entry remains unchanged.

### Fixed

- Removed the runtime dependency that exposed Inter loading to `ERR_CERT_AUTHORITY_INVALID` in the verification browser. The original Google Fonts URL was valid; its certificate was issued through the environment's Cloudflare TLS interception CA, which Chromium did not trust. No certificate-validation bypass or substitute font was introduced.
- Fixed `/favicon.ico` returning HTTP 404. Both icon formats now return HTTP 200 with the appropriate content types.

### Preserved

- Application rendering, content, navigation, project/experience/service interactions, overlays, cursor, scroll progress, reveals, parallax engine, responsive rules, and reduced-motion behavior. Contact remains navigation/email behavior; no contact modal was added.
- Dependencies, configuration, deployment scripts, and application/motion TypeScript are unchanged. The only website source changes are the CSS font declarations and HTML favicon links.

### Regression Testing

- `pnpm exec tsc --noEmit` passed. `figma make verify-deploy` passed the production build and deployment-output validation; no production publish was performed.
- Verified font/license/icon production copies against their source bytes, ICO directory entries and PNG signatures, correct deployment-base URLs, absence of Google Fonts URLs in production CSS, and HTTP 200 responses for local assets. `git diff --check` passed.
- In Chromium without certificate bypasses and with Google Fonts hosts blocked, confirmed actual custom Inter rendering at weights 400/500/600, not merely a declared font-family. No external Google Fonts requests were needed. Visually inspected desktop and mobile typography.
- Checked navigation, all four project hover/detail interactions, architecture-node and chapter interactions, all three experience details, stack hover/focus, all five service details, contact destinations, custom-cursor states, Close/Escape, initial close-button focus, body scroll locking, and mobile touch opening.
- Checked 1920/1440/1280/1024/768/390 px layouts without horizontal overflow, documented navigation/sticky/cursor fallbacks, and reduced-motion neutral layers and usable overlays.
- Simulated slow/fast continuous scrolling, stepped/rapid wheel input, and alternating direction in the browser; motion values remained finite and progress remained in range. A full scroll sweep revealed all 19 page reveal elements and reached progress 1 at the bottom. These checks do not certify physical-input jitter or measure frame-rate performance.
- Final isolated browser run reported no console errors or JavaScript exceptions. Loaded the built production bundle through a static-file browser fixture: app mounted, four projects rendered, local Inter loaded, both icon paths were requested, and no runtime errors were reported. This was not a live published-site test.

### Notes

- Physical trackpad/mouse-wheel testing remains unperformed, as does cross-browser/device hardware validation. Verification is limited to the tested Chromium coverage; existing documented accessibility limitations are not remediated by this change.
- An intermediate simulated-input run was interrupted after a background-tab CDP wheel acknowledgment stalled. Repeating the scroll checks in an isolated foreground browser succeeded. A direct live-scroll-height assertion was replaced with checks appropriate to the documented cached scroll range; the engine was not modified.

## 2026-10-01 — Typed Project Editorial Content Foundation

### Added

- Provider-independent `PortfolioProjectMetadata`, `ExistingProjectNarrative`, and composed `PortfolioProject` types in `src/app/domain/portfolioProject.ts`.
- Ordered metadata in `src/app/content/projectMetadata.ts`, with stable slugs for the four existing projects, and separate existing narrative records in `src/app/content/projectNarratives.ts`. Literal slug inference and typed exhaustive maps check narrative/visual coverage.
- Static application composition in `src/app/application/portfolioProjects.ts`; UI consumes domain-level metadata/narrative values without importing content sources or provider infrastructure.

### Changed

- Replaced the mixed local project dataset in `src/App.tsx` with the composed collection; project renderers read separate metadata/narrative fields, while presentation-only visual selectors stay in the UI. Project keys now use stable slugs rather than display titles. Selection, handlers, DOM structure, and motion attributes remain intact.
- Updated only relevant architecture descriptions, source-of-truth entries, and ownership boundaries. Documented the inspected gap before source changes: no GitHub integration, generated project model, repository, or store exists in this checkout. Those remain planned; this change does not create replacements.

### Fixed

- Separated owner-authored metadata and existing engineering narrative from presentation and any future GitHub-derived evidence model. No optional case-study field collection was added to an evidence model; no GitHub model or integration was introduced.

### Preserved

- Every original project field, narrative string, ordering, and visual choice; no project facts were invented or authenticated. Existing content remains placeholder/unverified where documented.
- Project list/detail design, navigation, hover/pointer/cursor interactions, chapter/architecture controls, Close/Escape, focus handling, body/nested scrolling, experience/stack/services/contact interactions, and responsive/reduced-motion behavior.
- All CSS, the motion engine, bootstrap/HTML, assets, configuration, dependencies, deployment scripts, and frozen baseline record/tag. No CMS, runtime fetching, new animations, store/repository, analytics, or full case-study system was added.

### Regression Testing

- `pnpm exec tsc --noEmit` passed. `figma make verify-deploy` passed the production build/output verification; no production publish performed. Production CSS retains the baseline hash, and font/license/favicon output bytes remain identical to source.
- Ad hoc data assertions reconstructed the old flat records and confirmed exact equality against `baseline-verified-2026-10-01`, including all four metadata/narrative records and presentation visual choices; unique slugs verified. A server-rendering comparison with portal-only stubbing produced byte-identical complete initial HTML. These are one-off checks, not a new repository-owned test suite.
- Final isolated Chromium 151.0.7922.173 run passed 75 browser checks: all project hover/scale/cursor states, details, architecture activation, nested chapter scrolling with unchanged document position, Close/Escape, focus restoration, and native Enter activation; all experience/service details, stack hover/focus, navigation, and contact destinations.
- Checked 1920/1440/1280/1024/768/390 px layouts, mobile touch/detail/Close reachability at 390 × 844, runtime reduced-motion neutral layers and usable detail dismissal, simulated slow/fast continuous and stepped/rapid wheel scrolling, alternating direction, and full reveal/progress sweep. Desktop/mobile rendering visually inspected.
- GitHub API/raw-content and Google Fonts hosts were blocked during the final browser run. No GitHub requests, browser console errors, or JavaScript exceptions were reported. Static checks found no new network access in the content/domain/application modules. Protected source/configuration/baseline files were verified unchanged; `git diff --check` passed.

### Notes

- The first browser harness attempt had input/position assertions and a transient missing-element failure, without application console exceptions. The final uninterrupted rerun used native Enter text input and captured locked document position after opening; all 75 checks passed without implementation changes for those harness issues.
- GitHub identity-to-slug mapping, evidence/editorial precedence, repository/store integration, remote validation/fallbacks, missing-narrative policy, and richer case-study schemas remain future scope. Current narratives are relocated baseline snippets, not a newly implemented case-study platform.
- Physical trackpad/mouse-wheel testing, cross-browser certification, measured frame-rate performance, and complete accessibility certification remain unperformed. Existing documented limitations are unchanged.

## 2026-10-01 — Engineering Case-study Model Boundary

### Added

- Independent readonly `CaseStudy` domain model in `src/app/domain/caseStudy.ts`: required project slug and optional overview/context/problem/role/constraints/architecture/decisions/implementation/challenges/results/learnings/visuals/links. Decision records support reasoning and trade-offs without imposing a universal section sequence.
- Discriminated documented/not-documented results, required sources for numeric metrics, and typed structural visual payloads for graphs/flows/topology, sequence messages, code, terminal excerpts, and UI evidence. No visualization renderer or actual diagrams/assets were added.
- Sparse authored content in `src/app/content/caseStudies.ts`, with compile-time key/slug matching. The sole minimal Facility Importer seed references its existing problem/constraint/decision snippets and explicitly records no verified result evidence; no detailed Code Sentinel content or new project facts were written.

### Changed

- Added an optional separate `caseStudy` to the composed `PortfolioProject` application value and extended the existing `portfolioProjects` composition to associate by slug. Other projects have no case study; metadata and the compatibility narrative remain untouched.
- Updated relevant architecture ownership/data-flow/source-of-truth descriptions and protected decisions. `PortfolioStore` remains the intended future UI boundary, not an implemented store in this checkout; no repository/store replacement or duplicate was created.

### Fixed

- None. This is an additive model/integration boundary, not a UI, motion, or infrastructure defect fix.

### Preserved

- All existing project metadata/narrative values, ordering, selected details, current compatibility rendering, and visual choices. Case-study reasoning is not merged into a GitHub-derived model or automatically produced from README data.
- Application component source, CSS/motion, interactions, overlay lifecycle, responsive/reduced-motion behavior, assets, configuration, dependencies, and the frozen baseline record/tag. No runtime fetching, analytics, new state system, animations, detailed case-study renderer, or new visual evidence was introduced.

### Regression Testing

- `pnpm exec tsc --noEmit` passed. `figma make verify-deploy` passed the production build/output verification; no publish performed. Built CSS retains its baseline hash; fonts/license/favicon assets remain byte-identical.
- One-off virtual TypeScript contract tests accepted minimal/variable-depth cases, decision reasoning, sparse slug association, and structured visual variants; nine negative tests rejected missing identity, empty prose, metrics on unknown results, unsourced metrics, wrong visual payloads, missing alt text, executable link schemes, mismatched slugs, and readonly mutation. No persistent test file, framework, dependency, or test script was added.
- One-off unit/integration assertions verified authored registry sparsity, identity association, absent Code Sentinel/deeper content, explicit unknown results without metrics/summary, and verbatim seed prose. Original project metadata/narrative values and complete initial rendered HTML remained identical to the pre-change implementation (portal-only stubbing for server rendering).
- Chromium 151.0.7922.173 passed 76 browser checks: all project hover/cursor/scales, detail selection, architecture/chapter interaction, nested scrolling/body lock, Close/Escape/focus restoration, native Enter activation, navigation, experience/services details, stack hover/focus, and contact destinations.
- Checked 1920/1440/1280/1024/768/390 px layouts, mobile touch/detail/Close at 390 × 844, reduced motion before initial load and at runtime, simulated slow/fast continuous/stepped/rapid wheel/alternating scroll, and full reveal/progress sweep. Desktop/mobile project rendering visually inspected.
- GitHub API/raw-content and Google Fonts hosts were blocked during browser verification. No runtime GitHub requests, console errors, or JavaScript exceptions occurred. Static checks found no network calls in the new boundary and verified protected files unchanged. `git diff --check` passed.

### Notes

- The existing modal still consumes its compatibility narrative; the case-study model is available through application composition but does not change presentation. Its Facility Importer seed is not verified real-world evidence, and the old generic result claim was deliberately not promoted into documented case-study results.
- Runtime graph/reference/ID/URL/asset/finite-metric validation and evidence credibility review remain future import/publication/rendering requirements. Type safety does not authenticate facts or resolve references.
- Physical trackpad/mouse-wheel testing, cross-browser certification, measured frame-rate performance, full accessibility certification, and live production-site certification remain unperformed. Existing documented limitations remain unchanged.

## 2026-10-01 — Selected repository metadata contract and build-time synchronization

### Added

- Version 1 `RepositoryPortfolioMetadata` and normalized `RepositoryProject` contracts in `src/app/domain/repositoryProject.ts`. Repository evidence, owner-controlled editorial metadata, and raw README evidence remain distinct; engineering case studies retain their existing separate domain model.
- Dependency-free runtime validation in `scripts/portfolio-contract.ts`, explicit `owner/repository` allowlist in `scripts/selected-repositories.json`, and build-only fetching/mapping/output in `scripts/sync-github.ts`.
- Sparse `examples/code-sentinel/portfolio.json` containing only version and the supplied title. No repository URL, role, stack, architecture, outcome, metrics, or personal contribution facts were invented.

### Changed

- Production build now validates the example and selections and runs synchronization before Vite. `pnpm sync:github` exposes the same build-time operation. Derived snapshot/temp files are ignored; no dependencies or lockfile changes.
- Architecture documents metadata ownership, explicit selection, lowercase repository-name identity, revision-pinned file reads, validation, deterministic ordering, hidden filtering, absence/error policies, and the normalized future repository/store input boundary.
- Detailed case-study content is reserved for a separate structured JSON file referenced by discovery metadata, rather than embedded narrative fields in `portfolio.json` or repository evidence. Reference payload/asset import and rendering remain future work.

### Fixed

- Established the previously missing external metadata contract and sync/normalization foundation; no baseline UI, motion, or interaction defect was changed.

### Preserved

- All four current local project records, list order, compatibility narratives, case-study association, project visuals, interactions, detail selection/architecture/chapters, overlay lifecycle, navigation/contact behavior, typography, responsive/reduced-motion rules, and existing motion infrastructure.
- Application/UI/content/motion/CSS sources, assets, dependencies, Vite/TypeScript configuration, and frozen baseline record/tag remain unchanged. No runtime GitHub calls, duplicate repository/store, README scraping/rendering, visualization system, new animations, or UI redesign.

### Regression Testing

- Application `pnpm exec tsc --noEmit` and separate strict build-script type checking passed. `figma make verify-deploy` passed production build/output verification with the new sync preflight; no publish performed.
- 48 one-off contract/sync assertions passed using explicitly synthetic responses: sparse/full valid metadata, field/narrative/ID rejection, URL/path/visual validation, explicit selections/collisions, commit-pinned reads, mapped evidence, hidden filtering, deterministic ordering, missing-file fallback, access/network/invalid JSON failures, and token non-persistence.
- 11 isolated CLI/output assertions passed: generated schema/data, clear source/field diagnostics and nonzero exit on invalid metadata, prior snapshot untouched on failure, hidden exclusion, and stale output removal for empty selections. No maintained test suite, dependency, or test file was added.
- Chromium 151.0.7922.173 passed 67 browser regression checks against the existing preview: all project hovers/scales/cursor states, detail selection, architecture/chapter interaction, nested scrolling/body lock, Close/Escape/focus restoration, all experience/services details, stack disclosure, navigation, and unchanged email contact behavior.
- Tested 1920/1440/1280/1024/768/390 px layouts, modal opening at all six widths, mobile touch at 390 × 844, reduced-motion layers/navigation/detail use, simulated slow/fast/stepped/rapid/alternating wheel input, and full-page reveals/progress. No browser console errors or JavaScript exceptions in the completed run; no runtime GitHub requests with API/raw-content hosts blocked.
- Protected source/content/asset/config/baseline paths verified unchanged against the starting commit; `git diff --check` passed.

### Notes

- The selected repository list is intentionally empty because no verified repository owner/URLs or Code Sentinel contribution evidence have been supplied. Normal builds perform no GitHub requests; current local portfolio rendering remains authoritative. Live authenticated synchronization and factual project metadata publication have not been verified.
- `PortfolioRepository` and `PortfolioStore` do not exist in this checkout. This foundation provides their future normalized input without opportunistically creating or migrating those layers. Generated snapshots are not imported by current UI; activation requires separately scoped integration.
- Case-study/visual references currently receive syntax/path validation only, not file existence, payload, asset, or factual credibility checks. README remains raw evidence awaiting a separately scoped safe renderer.
- Physical trackpad/mouse-wheel testing and cross-browser certification remain unperformed. Known baseline accessibility/content limitations remain unchanged.

## 2026-10-01 — Portfolio-wide data contract and generic frontend consumers

### Added

- Root `portfolio.json` version 1 document containing all baseline identity, hero/navigation/section copy, project editorial/narrative fixtures, existing technical-art labels, implementation excerpts, experience/education/stack/capability content, contact/social/footer/accessibility labels, and nullable resume reference. `fixture: true` explicitly marks existing unverified content; no realistic personal/project facts or URLs were invented.
- Strongly typed source/normalized contracts in `src/app/domain/portfolioData.ts`; runtime portfolio/snapshot validation in `src/app/application/portfolioContract.ts`; immutable domain normalization in `normalizePortfolio.ts`.
- One static `PortfolioRepository` and one readonly `PortfolioStore`, replacing the previously planned boundary rather than introducing duplicate infrastructure. `App` supports store injection; generic sections receive domain data through props.

### Changed

- `src/App.tsx` no longer owns person/project copy or a slug-specific visual map. All current text, labels, identity/contact destinations, technical-art labels, project visual selection, detail copy, and row content are supplied by data. Existing JSX geometry, classes, motion attributes for current fixtures, and interaction lifecycle are preserved.
- `portfolioProjects.ts` now composes root content, optional eagerly bundled selected-repository snapshots, and separately authored case studies through validation/normalization → repository → store. Existing metadata/narrative exports derive from the same JSON rather than duplicate authored datasets.
- Existing project metadata validation moved unchanged to application-owned `repositoryContract.ts`; the build script re-exports it. Application code does not import scripts. Build/sync also validates portfolio-wide JSON before any network work; no runtime GitHub fetching.
- Matching root and project-repository editorial content joins by slug with documented precedence; evidence and raw README remain distinct from compatibility narrative and case studies. Visibility/order, links/URLs, case-study/technical-visual references and explicit missing-field placeholders are supported without new UI controls.
- The existing Facility Importer case-study seed remains unchanged when its fixture exists and is absent when that fixture is removed; an otherwise valid portfolio no longer requires that project identity. Existing positional motion cadence remains unchanged for current rows/groups and reusable for additional instances without slug-specific branches.
- Architecture updated for the implemented source/repository/store ownership, complete schemas, normalized data flow, generic consumers, fixture status, precedence, and still-future reference/CV/README rendering boundaries.

### Fixed

- Removed component-owned content and fixed project identity/visual coupling that prevented generic data consumption. No visual, motion, or interaction defect was redesigned.

### Preserved

- Original fixture copy, project order, row structure, technical art, typography, spacing, section layout/contrast, responsive rules, motion/hover/pointer/reveal behavior, navigation, modal/chapter/architecture interactions, Close/Escape/focus restoration, nested scroll/body locking, and email-only contact behavior.
- CSS, motion engine, application bootstrap/HTML, assets/fonts/favicon, dependencies/lockfile, package/Vite/TypeScript configuration, and frozen stable-baseline record/tag are unchanged relative to starting commit `fc9ff2f`. No new motion engine, event scheduler, router, CMS, runtime provider integration, visualization system, or CV control.

### Regression Testing

- Application and strict build-infrastructure TypeScript checks passed. `figma make verify-deploy` passed production build/output verification with root JSON preflight; no publish performed.
- 43 one-off contract/repository/store/generic-rendering assertions passed: exact fixture data preservation, deep immutability, valid/invalid content, safe URLs/email/targets, unique identities, visibility/order, normalized selected-snapshot evidence/editorial/README, explicit placeholders, case-study identity checks, novel project/person data, a fifth project without invalid motion values, and presentation/import boundaries.
- Additional integration checks passed for removal of all fixture projects (empty case-study registry/no hardcoded identity prerequisite), native Node root/shared-metadata validation and synthetic revision-pinned sync, and zero requests for empty selections. These do not authenticate synthetic facts or establish live GitHub synchronization.
- Exact server-rendered markup compared against the pre-change implementation: initial page, all four project detail variants, representative experience and capability details. Portal/hook stubs were used only for the comparison; browser lifecycle was checked separately.
- Final Chromium 151.0.7922.173 run passed 67 existing regression checks: all project hover/cursor/scales, selected details, architecture/chapter behavior, nested scroll/body lock, Close/Escape/focus restoration, all experience/capability details, stack disclosure, navigation/contact, six widths (1920/1440/1280/1024/768/390), touch at 390 × 844, reduced motion, simulated slow/fast/stepped/rapid/alternating wheel input, and reveal/progress sweep.
- No console errors/JavaScript exceptions or runtime GitHub requests with API/raw-content and Google Fonts hosts blocked. Protected source/asset/config/baseline paths verified unchanged; `git diff --check` passed. No persistent test suite or dependencies were added.

### Notes

- Current content remains explicit temporary fixture content, including existing unverified claims; typing/validation is not factual certification. Selected repository list remains empty and no verified owner/repository URLs were supplied.
- Detailed case-study/technical-reference loading, new visual renderers, safe README rendering, actual resume asset/CV activation, analytics, and live authenticated synchronization remain outside this task.
- Physical mouse/trackpad testing, cross-browser certification, full accessibility certification and measured frame-rate testing remain unperformed. Known baseline accessibility limitations are unchanged.

## 2026-10-01 — GraphQL pinned-source synchronization and analytics boundary

### Added

- `scripts/github-source.json` configures the provided portfolio owner/repository, without a project list. GraphQL `pinnedItems(first: 6)` discovery filters repository nodes, excludes portfolio infrastructure, validates owner identity, and preserves connection order.
- Portfolio-wide JSON retrieval, revision-pinned optional resume retrieval, PDF size/signature checks, atomic ignored `githubPortfolio.json` output and sync-owned resume publication/obsolete-file removal. Generated source/pin associations and repository normalization are checked before output.
- Application-owned typed `AnalyticsPort` with allowlisted `cv_download`, `project_open`, `contact_click`, `scroll_depth`, and `app_error`; isolated production-opt-in Vercel Analytics/Speed Insights adapter and privacy documentation in `PRIVACY.md`.
- Conditional, data-provided CV download link inside the existing footer content cell; no link is added to the unchanged null-resume fixture. Deployment-base-aware asset href and typed CV event.

### Changed

- Replaced the explicitly authorized manual project allowlist with owner pins; removed `scripts/selected-repositories.json`. Imported project ordering no longer uses editorial `order` or slug sorting. Hidden filtering preserves remaining pinned order.
- Production build now requires authenticated GitHub synchronization through `PORTFOLIO_GH_TOKEN` and `--production`; fixture mode is rejected by build and production composition. Required remote data/API failures stop before Vite with clear diagnostics and no stale/fixture fallback.
- Application composition selects the marked local fixture for offline development or a validated generated GitHub snapshot. Explicit development fixture synchronization remains available; it is not a production build override. Fixture case-study content no longer imports local JSON into production composition.
- Shared project contract adds an optional existing technical-art descriptor, using the same generic visual kinds/labels; no diagram system or new animation. Sparse metadata uses honest repository evidence or field-name placeholders, including blank descriptions.
- Bootstrap composes the analytics adapter and disposes listeners on HMR. Generic component callbacks depend only on the port. Depth events reuse navigation's existing scroll listener with a resize-cached range; no new motion scheduler. Added only the two requested Vercel SDK dependencies, with package-manager lockfile updates.
- `ARCHITECTURE.md` documents configuration, source ownership, contracts, pin ordering, validation/failure behavior, development mode, normalized store boundary, analytics and still-future README/case-study/visual-reference rendering.

### Fixed

- Prevented placeholder fixtures from silently becoming production content and prevented editorial ordering from overriding GitHub pinned ordering. No unrelated visual, motion or accessibility defect was changed.

### Preserved

- Existing generic row/detail presentation, technical art, typography, spacing, section contrast/layout, responsive rules, navigation, cursor, progress/reveal/parallax and hover/pointer composition.
- Existing three overlay lifecycles, project chapters/architecture controls, experience/services/stack interactions, native scrolling, Close/Escape, focus restoration, body/nested scroll behavior and email-only contact. No contact modal, router, CMS, runtime GitHub integration, duplicate repository/store or motion engine.
- CSS, motion engine, HTML, fonts/favicon, Vite/TypeScript configuration, local fixture content and frozen stable-baseline record/tag remain unchanged against starting commit `57e4af57400b41b1146371bd6e2fdac3e82d6bef`.

### Regression Testing

- Application TypeScript and separate strict Node/build-infrastructure checks passed; `git diff --check` passed. Explicit fixture synchronization/snapshot validation round trip passed; production fixture-mode rejection verified.
- Temporary assertions (no persistent test framework): 58 pinned-sync/validation/normalization/assets/analytics checks against synthetic GitHub responses; 43 existing source/repository/store/generic-rendering checks; 11 analytics runtime checks with stubbed SDKs covering async initial-event queue, middleware stripping, DNT/GPC, disposal and no-op mode.
- Five actual generic UI callbacks emit typed events through an injected port; conditional CV href verified. Exact server-rendered fixture markup matches pre-change initial page, all four project details and representative experience/capability details. Hooks/portals are stubbed only for these structural checks.
- Final Chromium 151.0.7922.173 regression run passed 67 checks: project hover/cursor/scale/details, architecture/chapters, nested scroll/body lock, Close/Escape/focus restoration, all experience/capability details, stack disclosure, navigation/contact, six widths (1920/1440/1280/1024/768/390 at height 900), touch 390 × 844, reduced motion, simulated slow/fast/stepped/rapid/alternating wheel input and reveal/progress sweep. Fine-pointer desktop was explicitly configured in the headless harness; initial no-fine-pointer harness assertions were corrected without source changes.
- No browser console errors/JavaScript exceptions or runtime GitHub requests in fixture regression tests with GitHub/Google Fonts hosts blocked. These are development-fixture checks, not real-data production certification.
- `figma make verify-deploy` correctly failed before Vite because `PORTFOLIO_GH_TOKEN` is not configured. Production build/output, real owner JSON/resume, live pin discovery/order and deployed analytics delivery could NOT be verified. No publish or workaround weakening the production guard was performed.

### Notes

- Implementation is activation/verification-pending, not a fully verified live GitHub portfolio. No actual pinned repositories/order were discovered. Synthetic test repositories and existing fixture names must not be reported as owner pins. The available public request was rate-limited and raw main-branch portfolio JSON unavailable; neither establishes the authenticated repository's content or default branch.
- Configure a secure owner token with required repository/GraphQL access, then run live synchronization and production verification. No manually supplied project URLs are required. The real document must satisfy the existing v1 schema and explicitly be non-fixture; no personal/project facts or metrics were invented.
- Analytics is disabled unless explicitly enabled on supported production infrastructure; application payload/privacy guarantees were tested, not vendor backend policy, delivery, retention or legal compliance. Application code adds no tracking storage/cookies/identifiers; ordinary provider HTTP transport remains subject to its reviewed policy.
- Detailed case-study/technical-reference importing, safe README rendering, physical mouse/trackpad hardware testing, cross-browser certification and full accessibility/performance certification remain unperformed or future scope. Historical baseline limitations are unchanged.

## 2026-10-01 — Pinned-source confirmation and synchronization reporting

### Added

- Successful sync output now lists every discovered repository in pinned order with its revision and project portfolio.json status: present/validated or missing/evidence fallback.

### Changed

- Architecture explicitly states that individual project URLs are not a prerequisite and authentication belongs only in the secure build environment. Corrected remaining testing terminology from empty selections to an empty pinned set; historical changelog entries remain intact.

### Preserved

- Existing GraphQL pinned discovery, repository-only filtering, source order, pin/unpin membership, production fixture rejection, validation/normalization, single repository/store, and build-only GitHub access. The obsolete manual allowlist remains absent.
- No frontend, visual, motion, interaction, responsive, dependency or configuration changes in this follow-up.

### Regression Testing

- Application and strict build-infrastructure TypeScript checks passed; 58 synthetic synchronization/validation/normalization/asset/analytics assertions passed; git diff --check passed.
- Retried live pnpm sync:github and production figma make verify-deploy. Both failed explicitly because PORTFOLIO_GH_TOKEN is absent. No real pins/order or project metadata presence were discovered; no live generated snapshot was written and no successful production build is claimed.
- UI/browser regression tests were not repeated for this diagnostic/documentation-only follow-up; UI and motion source files are unchanged. Prior checks remain historical evidence, not newly performed tests.

### Notes

- The inspected checkout already implements the requested pinned architecture; an older screenshot showing an empty manual selection file does not describe this current source. Development still intentionally displays marked fixtures until GitHub mode is activated with a valid synchronized snapshot.
- No project URLs or token values were requested in chat. Missing build authentication is distinct from missing project-selection implementation; no repository facts or discovered lists were fabricated.

## 2026-10-01 — Data-driven Calendly contact action

### Added

- Portfolio-wide `contact.calendly` configured to `https://calendly.com/abinashanandab/15min`, with owner-controlled booking label, `15 MIN · CALENDLY` detail and accessible duration/new-tab text in the same root `portfolio.json`.
- Optional typed booking contract and shared validation: HTTPS without credentials, nonempty labels, URL/labels supplied together or both omitted. Existing documents without booking remain valid.
- Native whole-row booking link alongside the email, equal desktop columns and vertical stacking at the existing ≤800 px breakpoint. Decorative arrows, existing focus outline, `_blank` and `noopener noreferrer` retained/used.

### Changed

- Extended existing `contact_click` event allowlist with `kind: calendly`. The injected AnalyticsPort and existing adapter/privacy gates remain the only analytics boundary; no URL or personal data is emitted.
- Updated architecture, motion ownership description, privacy event documentation and contact regression checklist for this additive action.

### Preserved

- Configured email/mailto, LinkedIn/GitHub, large editorial CTA, typography/colors, footer, navigation and all overlay behavior. Navbar Contact still anchors to the same section/data; no contact modal was created.
- Existing contact keyframes, central scene engine, reduced-motion/input fallbacks, native scroll and analytics lifecycle. No dependency, embed, API, token configuration, runtime Calendly request or separate data store added.
- Stable baseline record unchanged. Other local personal/project content remains explicitly marked fixture data; the public booking URL does not turn those placeholders into verified facts.

### Regression Testing

- Application TypeScript and strict synchronization-infrastructure TypeScript checks passed. Temporary verification scripts passed 58 existing synthetic sync/data/analytics assertions, 11 existing mocked analytics lifecycle/privacy checks, 12 focused booking contract/privacy/source assertions and five actual component render/callback assertions with an injected port (stubbed hooks/portal).
- Chromium 151.0.7922.173 passed 67 existing browser regression checks: project hover/details, experience/services, stack, navigation, cursor, modal Close/Escape/focus/body lock, six widths, touch, reduced motion, simulated wheel patterns and reveal/progress. No app console errors, JavaScript exceptions or runtime GitHub requests in development-fixture verification.
- Focused browser checks passed at 1920/1440/1280/1024/768/390 × 900: equal desktop columns, mobile stacking, no horizontal overflow, email/link/text/rel/target/arrow correctness, neutral reduced-motion transforms and finite normal-motion transforms. Actual Tab focus had a visible outline; Enter created a new tab at the exact configured booking URL while the portfolio remained open. Desktop/mobile/normal-motion screenshots visually inspected. No runtime Calendly requests from the portfolio before/after external-tab activation.
- `figma make verify-deploy` failed before Vite: `PORTFOLIO_GH_TOKEN` is not configured. Production build/output and live GitHub-sourced data could not be verified; the required synchronization guard was not bypassed. `git diff --check` passed.

### Notes

- Edits affect the local portfolio-wide source file; remote GitHub deployment/synchronization requires the usual repository publishing and authenticated build environment. No live Calendly scheduling flow, production analytics delivery, physical mouse/trackpad, cross-browser certification or complete accessibility audit was performed.

## 2026-10-01 — Canonical project content cleanup before GitHub activation

### Added

- Optional project metadata `narrative`, `implementation` and `caseStudyContent` contracts. The last is the existing distinct CaseStudy model, not narrative fields embedded in GitHub evidence. Shared runtime validation covers section shape, result status, sourced finite metrics, safe links, unique identifiers, graph endpoints and visual references.
- Maintained offline `pnpm test` suite using the existing Node/TypeScript/React dependencies. Tests cover alternate identity/hero/projects/order/experience/stack/services/contact rendering, data-only add/remove/hide/reorder, self-contained repository content, synthetic pins/sync, failure paths, production fixture rejection and authored-source auditing.

### Changed

- Global portfolio document advanced to schemaVersion 2 because the root narratives registry and project visual/implementation siblings were removed. Fixture projects now hold their complete editorial content under metadata. Project metadata and generated snapshot envelopes remain schemaVersion 1; old global documents/snapshots must be migrated/regenerated before activation and fail explicitly if not migrated.
- Existing narrative/visual copy and sparse case-study seed moved into the canonical fixture JSON without changing their values. No new personal/project facts, metrics or outcomes were invented.
- Normalization consumes each pinned repository's own editorial metadata, including its narrative, implementation and inline case-study content, without looking up same-slug content in the global fixture. Pin filtering/order and the single repository/store remain unchanged.
- Architecture now documents inline caseStudyContent as the active self-contained source, superseding the earlier separate-file recommendation. Existing external caseStudy references remain accepted but unimported; inline/reference coexistence is rejected. Updated only the factual test instruction in AGENTS.md; stability/change rules remain intact.

### Removed

- Project-specific `src/app/content/caseStudies.ts` factory, injected case-study registry parameter and fixture-only composition branch.
- Unused `portfolioFixture.ts`, `projectMetadata.ts` and `projectNarratives.ts` compatibility adapters. No relocated TypeScript fixture or replacement registry was introduced.

### Preserved

- App, CSS, motion engine, navigation, hover/cursor, overlay lifecycle, responsive/reduced-motion behavior, Calendly, analytics implementation, baseline record, dependencies and build configuration are unchanged.
- README remains supporting raw evidence only, not a structured metadata/narrative source. Missing optional editorial content remains absent or uses explicit generic display defaults; production continues rejecting fixtures.

### Regression Testing

- `pnpm test`: 11 maintained offline tests passed, including actual generic React static rendering with a structurally different dataset and fully mocked GitHub requests. Motion hook and portal output are stubbed for static tests, not claimed as interaction coverage.
- Application TypeScript and strict synchronization-infrastructure TypeScript checks passed. Source text/AST audit found no fixture identity, companies, titles, descriptions, emails, personal URLs, dates or stack literals in presentation, and no obsolete registry imports in application source.
- All four projects' normalized metadata/narrative/visual/implementation/case-study values match the pre-cleanup commit. Exact initial React markup is unchanged in the static comparison (motion/portal stubs).
- Chromium 151.0.7922.173: 70 browser regression checks passed, covering all project hover/details/architecture, nested scroll/body lock/Close/Escape/focus restoration, experience/services, stack disclosure, navigation/contact/footer, six widths (1920/1440/1280/1024/768/390 × 900), mobile touch at 390 × 844, reduced motion, simulated slow/fast/stepped/rapid/alternating wheel input and reveal/progress. Desktop/mobile contact screenshots visually reviewed; no app console exceptions/errors or runtime GitHub/Calendly requests observed.
- Production verifier stopped at the unchanged missing-token guard before Vite or GitHub requests. No real synchronization was activated, no token was requested, and no production build success is claimed. `git diff --check` passed.

### Notes

- Ready for repository content setup using global schema v2 and project schema v1. Live activation/deployment certification remains a separate task. Existing v1 global documents and generated snapshots require migration/fresh synchronization, not a silent compatibility fallback.
- Rich CaseStudy content is validated and exposed through the store but is not yet rendered as new detail sections. The unchanged modal consumes project narrative/implementation; external case-study/visual assets and safe README rendering remain future work. Missing content defaults do not establish engineering facts.
- Authored fixtures now exist only in JSON data; documentation, synthetic tests and GitHub owner configuration are not UI-authored content. Physical input/cross-browser certification, full accessibility/performance auditing and production analytics delivery remain unverified.

## 2026-10-02 — GitHub-backed content activation: real portfolio data, pinned projects and token hardening

### Added

- Real root `portfolio.json` (`schemaVersion: 2`, `fixture: false`, `projects: []`). Identity, experience, education, stack, capabilities and contact are drawn only from the owner's Master CV, profile data that was already public in the repository's history, and the pinned repositories' READMEs. No phone number is included, `resume` is `null` (owner decision, see Notes), and the Calendly URL `https://calendly.com/abinashanandab/15min` is preserved in data.
- Root `portfolio.json` published to the three repositories currently pinned on the owner's GitHub profile, in pinned order: `SynthGraph` (`02e525c`), `ParkRabbit` (`4941e6e`), `Eber-app` (`3ca00df`). Each file uses the existing project metadata contract (title, summary, category, role, year, stack, highlights, links, visual, narrative, implementation). `kicker` and `caseStudyContent` are deliberately absent because no verified source exists for them.
- `tests/github-activation.test.mjs` (14 offline tests): pin query limit, typename filtering and counts, over-size/null/foreign-owner rejection, empty pin set, hidden-pin semantics, invalid/missing project metadata, production validity and privacy of the checked-in root document, fixture and placeholder rejection, missing/incomplete portfolio-wide data, the build entry point refusing fixture mode and a missing token without writing generated data, token confinement (Authorization header only; absent from output, errors, generated data, client sources and a built `dist/`), and zero network requests on render.
- Sync diagnostics: owner login, pinned items returned, repositories after filtering, per-repository present/missing `portfolio.json`, absent optional metadata fields, hidden state and revision.
- Production guard: a document marked `fixture: false` is still rejected if its contact email, social links or Calendly URL use a reserved placeholder host.
- `.env.example` (empty `PORTFOLIO_GH_TOKEN`) with least-privilege guidance, and a `.gitignore` exception so it stays tracked.

### Changed

- The development fixture moved from root `portfolio.json` to `fixtures/portfolio.fixture.json`. The portfolio repository is also this repository, so one root file cannot be both the production document the sync fetches and a `fixture: true` document. Consumers updated: the dev-only glob in `portfolioProjects.ts`, sync fixture mode, and `tests/content-architecture.test.mjs`. `pnpm dev` still defaults to the fixture.
- One client-side error message no longer names `PORTFOLIO_GH_TOKEN`, so the variable name is absent from the client bundle.
- In `tests/content-architecture.test.mjs`, only the synthetic production document now uses non-reserved hosts, so it remains a valid production document under the new guard.
- `ARCHITECTURE.md` updated to describe the fixture location, the real root document, the new guard and diagnostics, and the verification status. No protected-system or change-protocol document was weakened.

### Fixed

- None. No existing defect was corrected.

### Preserved

- `src/App.tsx`, `src/useParallaxEngine.ts`, `src/index.css`, `index.html`, the Vite configuration, overlays, cursor, scroll progress, reveals, analytics port/adapter and privacy behavior are unchanged. The sync's pin discovery, ordering, validation, atomic generation, resume handling, store boundary and single-repository design are unchanged apart from the additive items above.

### Regression Testing

- `npx tsc --noEmit` and the strict build-script type check passed. The Node test runner (the `pnpm test` script; pnpm is not installed in this environment, so Node was invoked directly): 25 tests passed, 0 failed, 0 skipped, including the built-bundle scan.
- Rehearsal, not the production path: the real `syncPortfolio` code ran against live GitHub data read through the owner's authenticated `gh` CLI (owner `Abinash-Anand`, 3 pinned items returned, 3 repositories, order SynthGraph, ParkRabbit, Eber-app), serving the then-unpublished `portfolio.json` files locally. All three project files and the root document validated; the absent optional metadata was `kicker, caseStudyContent` for each.
- `vite build` against the rehearsal snapshot succeeded. The `dist/` scan found no `PORTFOLIO_GH_TOKEN`, GitHub API host, token-shaped string, `Alex Morgan` or `alex@example.com`.
- Browser (Claude desktop app embedded Chromium pane, `vite preview` of that build, simulated input only): the page showed the real identity and projects in pinned order; no console messages; the only requests were the page, JS, CSS and font, with no GitHub or Calendly request. At 1920/1440/1280/1024/768/390 px there was no horizontal overflow, clipped text or spill; at 1024 px and below the two longest role titles wrap inside their cells. At 1440 px all 3 project, 3 experience and 5 capability overlays opened with the correct selected content, locked the body, closed and restored scroll position. Native Enter activation, Escape and focus restoration to the triggering row worked. At 390 px every overlay type opened, scrolled natively without moving the document, and closed; Close was inside the viewport once rendering was forced. Stepped, rapid and alternating wheel input left all 405 written scene values finite and `--progress` exactly equal to `scrollY / range`, reaching 1 at the bottom with 18 of 18 reveals; hovering a project while scrolling disclosed its description, wrote the project-pointer variables and showed the `OPEN ↗` cursor label. A control run of the unchanged overlay code against the fixture on the existing dev server behaved the same where compared, and showed the dev preview still serves the fixture after the move.
- Not performed: the real authenticated `sync:github`/`build` (no `PORTFOLIO_GH_TOKEN` in this environment; the owner chose to supply it), the Vercel production-build environment, `prefers-reduced-motion` before load and at runtime (no emulation control in the available browser tool; motion and CSS code are unchanged), physical trackpad/mouse and real touch input, cross-browser/device checks, performance recordings, and the initial Close-focus timer (not observable in the embedded pane, where `document.hasFocus()` is false; identical on the control run). No maintained browser regression suite exists, so none was run.

### Notes

- Remaining blockers for "GitHub integration complete": (1) run `pnpm sync:github` / `pnpm build` once with a real `PORTFOLIO_GH_TOKEN` and record the output; (2) set `PORTFOLIO_GH_TOKEN` in the Vercel project's Environment Variables and confirm a production build. The Vercel production deployment of `2f7f94f` failed before this change; its log was not accessible here, so the cause is unconfirmed (an unconfigured token and the fixture-marked root document would each fail the production guards by design).
- Owner decisions and unverified content: `resume` is `null` because the Master CV contains a phone number and the repository is public. The availability text `Open to new opportunities`, the LinkedIn URL (taken from earlier public profile data; LinkedIn blocks automated checks), and the omission of the Instagram link are owner-confirmable. `Eber` is described only from its README and the CV's Elluminati entry; no claim about that repository's origin is made.
- Findings from real content: at 390 px the single-word project title `SynthGraph` is 15 px wider than its content box in the detail overlay; it stays inside the viewport (0 px past it at 360 px) and was left as is because typography is protected. The stack group `AI / Systems` was renamed `Engineering` in data because its former items had no basis in the owner's work. The pinned repositories were updated through direct commits to their default branches (ParkRabbit's `main` is branch-protected; the owner's permissions allowed the commit).
- `.github/workflows/ci.yml` still runs Angular-era scripts that no longer exist in `package.json`; it is outside this change and was not modified. `.github/workflows/scheduled-deploy.yml` can rebuild daily through a Vercel deploy hook (secret `VERCEL_DEPLOY_HOOK`) so pin changes appear without a manual build. `REGRESSION_CHECKLIST.md` lines that name fixture content describe the development fixture, not the production data.

## 2026-10-02 — Serve Inter and favicon.ico as regular git blobs (untrack from Git LFS)

### Fixed

- The live site (`abinashanand.vercel.app`) served 129–130 byte Git LFS pointer text in place of all seven `public/fonts/*.woff2` files and `public/favicon.ico`, because `.gitattributes` routed `*.woff2` and `*.ico` through Git LFS and Vercel does not fetch LFS objects. Inter therefore never loaded in production (`document.fonts.check('500 14px Inter')` was false, with an OTS "invalid sfntVersion" console warning per font), the page fell back to Arial, and the `.ico` favicon was unusable. The defect predates the 2026-10-02 activation entry: the same pointers were already present in `2f7f94f`, and no earlier successful production deployment of this React build existed to expose it.
- Cause removed: the `*.woff2` and `*.ico` LFS rules in `.gitattributes` were replaced with `binary` rules, and the eight files were re-committed so git stores their real bytes. Other LFS rules are unchanged; no LFS-tracked file remains in the repository.

### Preserved

- Font family, weights, `@font-face` declarations, CSS, application and motion code, dependencies and configuration are unchanged. Each re-committed file is byte-identical to its original: the sha256 of every file equals the oid in its former LFS pointer. The file history keeps the earlier pointer commits; their LFS objects remain in LFS storage.

### Regression Testing

- Built with `vite build`: `dist/favicon.ico`, `dist/favicon.svg` and all seven `dist/fonts/*.woff2` plus the license are byte-identical to their `public/` sources, and the built CSS references the same `/fonts/*.woff2` URLs. `tsc --noEmit` passed and 25 of 25 tests passed. Live-site verification after deployment is recorded in the follow-up note below.

### Notes

- `.gitattributes` carries a "Generated" header from the project template. If a platform tool regenerates it, the LFS rules for `*.woff2`/`*.ico` could return and reintroduce the defect; the comment beside each new rule states why. `*.woff`, `*.ttf`, `*.otf`, `*.eot` and the remaining LFS rules were deliberately left alone as no such files are in use.

### Follow-up verification (live site, 2026-10-02, after `c413349` deployed)

- Vercel production deployment of `c413349` succeeded. Every font and icon file now served by `abinashanand.vercel.app` is byte-identical to its `public/` source with the correct content type: `inter-*.woff2` (all seven, `font/woff2`), `favicon.ico` (3765 bytes, `image/vnd.microsoft.icon`) and `favicon.svg`.
- The rebuilt bundle still embeds the GitHub snapshot (owner `Abinash-Anand`, portfolio revision `c413349…`, pins SynthGraph, ParkRabbit, Eber-app in order) and contains no `Alex Morgan`, `PORTFOLIO_GH_TOKEN`, GitHub API host or token-shaped string.
- In the embedded Chromium pane, Inter now loads in production (`document.fonts.check('500 14px Inter')` is true; the latin face reports `loaded` and its 48256-byte body decodes). A reload added no new font-decode warnings to the console; the ten warnings still listed in that tab's buffer came from earlier visits before the fix.
- The six-width layout audit (1920, 1440, 1280, 1024, 768, 390) on the live site matches the earlier local Inter-rendered results: no horizontal overflow, clipped text or spill, three projects, and identical experience-row heights (76/76/76 at 1920–1280, 95/76/95 at 1024, 119 at 768, 119/119/138 at 390). Simulated viewport emulation only; interactions and motion were not re-run because no application, CSS or motion code changed in this fix.

## 2026-10-02 — Replace the stale Angular-era CI workflow

### Fixed

- `.github/workflows/ci.yml` still described the previous Angular project and failed on every push since the React migration (`2f7f94f`, `d0ad8fe`, `c413349`, `7d1eb01`). The recorded failure was at `actions/setup-node`: `cache: npm` requires `package-lock.json`, but this repository tracks `pnpm-lock.yaml`. The later steps (`npm run format:check`, `lint`, `typecheck:scripts`, `test:scripts`, `npm test -- --no-watch`) name scripts that no longer exist in `package.json`, so the workflow could not have passed even with caching fixed.
- The workflow now installs with the pnpm version pinned in `.mise.toml` (`pnpm install --frozen-lockfile`, cached through setup-node) and runs, on Node 22 (the declared toolchain) and Node 24: the application type check, the strict build-script type check, an offline build, `pnpm test`, and `pnpm audit --prod --audit-level=high` (Node 24 only). It adds a concurrency group that cancels superseded runs and a 10 minute timeout; `permissions: contents: read` is retained.

### Changed

- The build step deliberately does not run `pnpm build`. That is the production build: it runs the authenticated GitHub sync and refuses fixture data, so it needs `PORTFOLIO_GH_TOKEN`, which Vercel provides and which GitHub does not give to pull requests from forks. CI instead runs the sync in `PORTFOLIO_DATA_MODE=fixture` and `vite build`, with no secret and no GitHub request. The output is never deployed; it exists so the test that scans a built bundle for tokens and GitHub hosts runs instead of skipping.
- `ARCHITECTURE.md` gained a short description of what CI does and does not certify.

### Preserved

- `.github/workflows/scheduled-deploy.yml`, all application, CSS, motion and content code, scripts, tests, dependencies and the Vercel build are unchanged. No formatting or lint gate was added: no lint script exists, and `oxfmt` has not been applied to this code base, so a format check would fail on untouched files.

### Regression Testing

- Both workflows pass the `@action-validator/cli` schema check. Each step was run exactly as written in a clean clone of the committed tree (no `node_modules`, no `package-lock.json`) using the lockfile's dependency versions (for example vite 8.0.5, TypeScript 5.9.3): `pnpm install --frozen-lockfile`, both type checks, the fixture sync and `vite build`, and `pnpm test` all passed on Node 24.11.0 and on Node 22.23.3, each with 25 of 25 tests and 0 skipped, so the built-bundle scan executed. `pnpm audit --prod --audit-level=high` reported no known vulnerabilities. The first attempt at the Node 22 run silently used Node 24 because of a PATH mistake; it was discarded and redone with the version asserted.
- Not verified locally: execution on GitHub's Linux runners, which is checked by the first run after this commit.

### Notes

- A passing CI run covers types, offline tests and an offline build only. It does not certify the real-data production build (Vercel), browser interaction, motion or accessibility.
- `package-lock.json` remains an untracked local file; CI and Vercel resolve dependencies from `pnpm-lock.yaml`.

### Follow-up verification (GitHub Actions run for `8e81bab`, 2026-10-02)

- The first run of the new workflow passed on GitHub's Linux runners for both matrix legs, Node 22.23.3 and 24.21.0, with no failing or unexpectedly skipped step. Each leg reported 25 of 25 tests passed and 0 skipped, including the built-bundle token/GitHub-host scan; `pnpm install --frozen-lockfile`, both type checks and the offline build passed; the production dependency audit (Node 24 leg only) reported no known vulnerabilities.
- This confirms the workflow executes as designed on its target runners. It does not change what CI certifies (see Notes above): real-data production builds remain Vercel's, and browser behavior was not exercised by CI.

## 2026-10-02 — Repository history: remove the Claude co-author trailer and keep it out

### Changed

- Twenty-six commits on `main` were recreated with the `Co-Authored-By: Claude` trailer removed from the message: the range runs from the first commit that carried the trailer (`d629198`, parent `387946b` untouched) to the then-tip (old `fd01d42`, now `3d2da0b`). Author, committer, author/committer dates, parent structure and every tree are unchanged: for each recreated commit `git rev-parse <old>^{tree}` equals `git rev-parse <new>^{tree}`, and the tip tree is identical. Nothing before that range, and no other repository, was touched. `main` was force-pushed once with `--force-with-lease` after the rewrite was shown and approved.
- Hashes cited in earlier entries for this repository's `main` therefore changed: `2f7f94f` → `a4266ea`, `d0ad8fe` → `aabc3a3`, `c413349` → `120a25e`, `7d1eb01` → `ac5ecfd`, `8e81bab` → `c79673a`. The earlier entries are left as written (see Rules); read them with this mapping. Hashes of commits in other repositories (the `SynthGraph`, `ParkRabbit` and `Eber-app` snapshot revisions) are unaffected.
- Going forward, every commit is authored and committed by the owner's configured GitHub identity with no attribution trailer. This is enforced outside the repository (not tracked by git): local `user.name`/`user.email`, a `commit-msg` hook that rejects an author or committer other than the owner's identity and any Claude/Anthropic attribution in the message, a `pre-push` hook that checks author, committer and message of every outgoing commit before the existing Git LFS step, and the Claude Code `attribution` setting (`commit` and `pr` empty, `sessionUrl` false).

### Preserved

- Application, CSS, motion, content, scripts, tests, dependencies and deployment are unchanged by this step. The working tree before and after the rewrite is byte-identical.

### Notes

- GitHub's contributor graph (Insights) and the REST contributors endpoint now list only the owner. The repository page sidebar and the GraphQL `mentionableUsers` list still showed `claude` when last checked. The cause is not determined: it may be GitHub's cached recalculation, or the pre-rewrite commits that stay reachable through merged branches (`redesign/v2`, `chore/drop-v2-ui`, `fix/hydration-cls`) and `refs/pull/*/head`. No further rewrite or branch deletion was performed. `ParkRabbit`, `Eber-app` and `SynthGraph` still show the contributor and were deliberately left alone.
- The `commit-msg` and `pre-push` hooks live in `.git/hooks` and are not versioned; a fresh clone must reinstall them for the same guard.

## 2026-10-02 — Engineering Stack brick wall and focused motion refinement

### Added

- `src/stackLayout.ts`: a pure, deterministic brick-wall layout for the Engineering Stack. It receives the normalized `portfolio.technologies` groups and returns one rectangular tile per skill with a column span for each of three grids (12 columns at desktop, 7 at ≤1100px, 2 at ≤800px). Spans follow the length of the skill name (short names get narrow tiles, long names wide ones); rows are packed greedily, each row's spans are scaled to fill it exactly (largest remainder, so no gaps and no overflow), and neighbouring rows are offset by up to one column so their seams do not line up, like brickwork. The module contains no skill, category or project name.
- `tests/stack-bricks.test.mjs` (11 tests): every row of all three grids fills exactly for any number of skills; the layout is deterministic and keeps order, names, categories and references; widths follow content and seams are staggered; very long names never overflow a row; the rendered stack contains exactly the technologies in the data; data-only edits (add, remove, reorder, recategorise, a larger set) change the field with no component change; neither the component nor the layout hard-codes a skill, category or project; content layers carry no scroll-mapped opacity; structural parallax travel is small and nothing scales or rotates with scroll; reveals are enter-triggered once; the capability row keeps its inversion while its detail is open.

### Changed

- **Engineering Stack** (`Stack` in `src/App.tsx`, `.stack-field`/`.stack-tile*` in `src/index.css`): the grouped list is replaced by independent rectangular tiles with hairline borders on the paper background — no gradients, shadows, rounded corners or ratings. Each tile shows a two-digit index, the skill, its category as a subtle label and the "Used in" count from the existing data. Category order and membership come from the data and remain visible as the per-tile category label. Hover/focus inverts the tile to the existing black/light treatment and nudges the name 6px; the "Used in" reference replaces the category label in place on hover/focus (desktop) so no tile reserves space for hidden text. ≤800px the reference is hidden and the field is a two-column wall. Reduced motion swaps the label instantly with no transform.
- **Reveals**: content reveals are enter-triggered once and never reverse. The reveal observer is unchanged (adds `.is-visible` once, then unobserves); the experience, service and stack rows and the contact block now use `.reveal` so their opacity is set by the one-time reveal rather than by scroll position, with the existing `cubic-bezier(.16,1,.3,1)` easing. Stack tiles stagger by column (≤5 steps × 45ms).
- **Structural parallax reduced**: scroll-mapped opacity, scale and horizontal drift were removed from content layers (hero title/summary/meta, section headers, project copy/meta/index, experience cells, about, service rows, contact). Their travel is now a small vertical offset (≤14px for most layers; hero title −40px and summary −60px, hero label −20px, contact ≤26px, service arrow ≤8px horizontal). Decorative and ambient layers (hero grid and orbit art, scroll cue, project backdrops, art and overlays, contact grid) and the overlay internals (`ProjectDetail`, `ArchitectureDiagram`) keep their original parallax and opacity behavior.
- **Four-level motion hierarchy** (documented in `MOTION_SYSTEM.md`): ambient/decorative parallax, one-time entrance, hover/focus response, and the overlay hand-off. Each layer type belongs to exactly one level.
- **Capability row → overlay hand-off**: the selected service row now keeps its black inversion (`.service-row.is-selected`, same treatment as hover) while its detail overlay is open, so the row visibly "holds" the state it opened from. The overlay architecture, portal, scroll lock and focus handling are unchanged.
- Documentation updated: `MOTION_SYSTEM.md` (reveal rule, motion hierarchy, stack hover, service hand-off, parallax table), `ARCHITECTURE.md` (stack layout module, data row, reveal row, ≤800px row), `REGRESSION_CHECKLIST.md` (Stack section).

### Preserved

- Native scrolling is untouched: no scroll library, snap, wheel interception or competing scheduler; the single central scene engine and its read → calculate → write loop, geometry cache, `--scene-*` variables and invalidation are unchanged. `src/useParallaxEngine.ts` was not edited.
- Data flow (GitHub pins → sync → generated JSON → repository/store → components), content, copy, typography, spacing, light/dark sections, navigation, project order and visuals, project row hover/pointer interaction, the detail overlays and their scrolling, and the scheduled-deploy and CI workflows are unchanged.

### Regression Testing

- `pnpm exec tsc --noEmit` and the strict build-script type check passed; `node --experimental-strip-types --test tests/*.test.mjs` passed 36 of 36 with 0 skipped (the built-bundle token/GitHub-host scan executed against a local `vite build`). The authenticated sync was not re-run for this change because no data, sync or contract code changed; the content audited below is the GitHub-mode snapshot of revision `3d2da0b` (the pinned `SynthGraph`, `ParkRabbit` and `Eber-app`, in that order).
- Layout audit in the embedded Chromium pane (simulated viewports) at 1920, 1440, 1280, 1024, 768, 390 and a ~360px width, against the real three-project, 19-skill content: no horizontal overflow, no clipped or overflowing tile text, every row fills the field exactly with a uniform height, correct project order and real content, no console errors, and no runtime GitHub or Calendly request. Lg rows are 5/5/4/3/2 tiles with zero seam coincidences; the 7-column grid lays out three tiles per row with zero coincidences; ≤800px is two columns.
- Motion probe on the production preview, scrolling slowly, fast and in stepped alternating directions across all sections (before → after): content layers scrolled above the viewport had opacity ≈0 → 1; the lowest opacity of a revealed on-screen content layer was 0.10 → 1; maximum structural travel was 190px vertical / 34px horizontal → 60px / 8px; reveal classes removed after being added: 0, and no element revealed more than once. Project hover while scrolling, repeated section-boundary crossings and the capability-row open/close cycle were exercised; the selected row stays inverted while open.
- Reduced motion was verified by emulation only: a scratch build with the media query forced to match and `matchMedia` stubbed (the pane cannot toggle `prefers-reduced-motion`). In it, reveals complete with no transform and the stack hover swaps instantly. Not verified with the operating system setting.

### Notes

- All scrolling and pointer input was simulated through the embedded browser; no physical trackpad, mouse wheel or touch device was used. The pane reports the page as hidden, so transitions only progress when a frame is forced; timings were therefore checked from computed styles and class changes rather than watched in real time.
- The overlay internals (`ProjectDetail`, `ArchitectureDiagram`) still map opacity to scroll position inside the overlay; they were out of scope and deliberately left alone. At ≤390px the long `SYNTHGRAPH` title in the detail overlay still spills about 15px: typography is protected and this predates this change.
- A cursor label for stack tiles was not added: the content contract has no field for it, and inventing one would extend the data model.
- `package-lock.json` remains an untracked local file and was not staged.

### Follow-up verification and correction (live site, 2026-10-02, after `c1e5452` deployed)

- CI for `c1e5452` passed on both matrix legs (Node 22 and 24), 36 of 36 tests and 0 skipped on each, and the Vercel production deployment succeeded. On `abinashanand.vercel.app` at 1440px (simulated): 19 tiles in a 12-column field with rows of 5/5/4/3/2, no horizontal overflow, no clipped tile text, projects in the order SynthGraph, ParkRabbit, Eber, Inter loaded, only the site's own origin requested (no GitHub or Calendly request) and no console errors. At 390px: a 2-column field, no overflow and no clipped tile text.
- **Defect found and corrected.** `.stack-tile-foot small{display:block}` (specificity 0,1,1) outranked the bare `.stack-tile-ref{display:none}` (0,1,0) used by both the ≤800px rule and the reduced-motion rule, so neither ever applied. At ≤800px the "Used in" label was therefore `display:block` at `opacity:0` (invisible and out of layout, but in the accessibility tree, contrary to the documented "hidden"). In reduced motion the existing `.reveal *{opacity:1!important}` also forced it to full opacity, so every tile showed "Used in N" on top of its category label until hovered (seen in every tile of a live-page screenshot with the site's own reduced-motion rules applied, and measured as overlapping on the first tile).
- The earlier statement in this entry that reduced motion was verified overstated what was checked: reveals completing without transform and the hover swap were confirmed, but the idle state of a tile was not, which is where the defect sat. Both rules now use `.stack-tile-foot .stack-tile-ref{display:none}`, with a comment beside the base rule explaining why, and `tests/stack-bricks.test.mjs` asserts exactly two such rules and no bare, outranked form (checked to fail against the CSS of `c1e5452`).
- Verification of the fix: with the site's reduced-motion rules applied to the page, all 19 idle tiles show only the category (0 labels displayed over it), hovering a tile gives the black inversion, no name translation, the "Used in" label shown and the category hidden; at 390px the label is `display:none` with a 2-column field, no overflow and no clipped text. `pnpm exec tsc --noEmit` and the full offline suite (36 of 36, 0 skipped, bundle scan included) pass. Reduced motion is still verified by emulation (the site's `prefers-reduced-motion` rules applied unconditionally), not through the operating system setting.

## 2026-10-02 — Content pass: Master CV, repository evidence and a fourth project

### Changed

- **Root `portfolio.json`** (the only file in this repository that changed content):
  - Experience periods are month-precise as on the Master CV (`Jun—Aug 2026`, `Dec 2024—Apr 2025`, `Oct 2023—Oct 2024`). Education now names the institution, the dates and, for the M.Sc., `(expected)`, as on the CV.
  - The Engineering Stack grew from 19 to 26 tiles in the existing four categories: JavaScript, FastAPI, Stripe, LangGraph, TypeORM, Vitest and Pytest were added, and `usedIn` now names pinned projects and CV employers that actually use the technology (TypeScript, React, MongoDB, CI / CD, Automated testing and REST APIs gained `FounderX`; TypeScript, Node.js and REST APIs also gained `Eber`, `SynthGraph` or `ParkRabbit`). Every relationship was checked against the cloned repositories (dependency manifests and source imports) or the CV: 45 pairs, 0 failures, and the check fails on deliberately false pairs.
  - Order inside the Frontend and Engineering categories was adjusted (Frontend is now TypeScript, React, Angular, Next.js, JavaScript, RxJS; Engineering is REST APIs, Docker, Automated testing, CI / CD, Vitest, Pytest) because the real-data seam test of the brick layout rejected the first order (three coincident seams at desktop width, and a single full-width last tile at 801–1100 px). `usedIn` is kept to two names for two-column tiles (React, Python, Docker) because three names wrapped onto the skill name at 1280 px, so `FounderX`'s Python and Docker use is true but not listed.
  - Not added because the contract has no field or the CV does not support it: spoken languages, GPA and phone number (the resume link stays `null`), `Jasmine` (the Eber specs are Angular scaffolds), `Java` and `Git` as tiles.
- **Project `portfolio.json` files** were written for `SynthGraph`, `ParkRabbit`, `Eber-app` and the new `FounderX`, each from the repository's README, source, manifests, workflows and tests plus the Master CV and the LinkedIn project text the owner supplied. They stay in their own repositories and are committed locally under the owner's identity but **not pushed**; production reads them from GitHub, so the live site is unchanged until they are pushed (and `FounderX` additionally has to be pinned on the GitHub profile).
  - Each file now has the fields the UI renders (summary, year, category, role, narrative, implementation, visual) plus a structured `caseStudyContent` (context, constraints, architecture, technical decisions drawn from the repository's own decision records where they exist, results, learnings, one diagram). The UI does not render `caseStudyContent` yet; the contract validates it.
  - Wording follows the evidence. `FounderX`: the LangGraph screening and decision nodes return placeholder scores, and the deterministic evidence-analysis modules (reliability, verification, contradictions, gaps) are implemented and unit-tested but are not called by the analyze endpoint, so the file says so and claims neither a working decision engine nor verified outcomes. `ParkRabbit`: the 500+ updates and 35% figures come from the CV, no benchmark exists in the repository, and the file says they are author-reported; the CV calls it a personal project while the repository description says it is a distributed-systems assignment, so neither label is used. `SynthGraph` takes the Hack-Nation Venture Labs context and key takeaways from the CV and the owner's LinkedIn text; its stale `docs/current-state.md` was not used.
- `ARCHITECTURE.md` and `REGRESSION_CHECKLIST.md` gained a short authoring note and one check about `usedIn` length and stack order.

### Preserved

- No application, CSS, motion, script, test or dependency file changed. The data contract, the data flow and the pinned-repository order logic are unchanged.

### Regression Testing

- The real `syncPortfolio` code and contract validation ran against the new files, reading live pin and repository evidence through `gh` and serving the staged `portfolio.json` files in place of the unpushed ones, with `FounderX` injected as a simulated fourth pin: all four project files validated, the document has `fixture:false`, and the projects render as SynthGraph, ParkRabbit, Eber, FounderX. The only optional field absent from every file is `kicker`.
- `pnpm exec tsc --noEmit`, the strict build-script type check and the offline suite passed (36 of 36, 0 skipped, built-bundle scan included).
- Browser audit of a production build of that snapshot in the embedded Chromium pane (simulated viewports): at 1920, 1440, 1280, 1024, 768, 390 and 360 px there was no horizontal overflow or clipped text, the stack had 26 tiles with every row filling the field (rows of 5/6/4/5/3/3 at desktop, three per row at 801–1100 px, two at ≤800 px), the experience rows did not spill, and all four project overlays opened and closed. A hover audit of the "Used in" text across 1920, 1600, 1440, 1366, 1280, 1180, 1101, 1100, 900 and 801 px found no tile where it touches the skill name. No console error came from the build, and the page made no GitHub or Calendly request.
- Not verified: a real authenticated `sync:github` run with the pushed files (it needs the owner's token and the push); that run, the Vercel deployment and the live site after the push; the "Used in" and overlay audits with physical devices.

### Notes

- Findings that predate this change and were left alone: in the project detail overlay the sticky case-progress rail overlaps the first decision column at 1440 px (the same on the live site), and the `SynthGraph` detail title spills 6 px at 768 px and 15 px at 390 px.
- The brick layout assigns widths from the skill name only. Some skill counts or orders leave a single full-width tile in the last row at 801–1100 px, and long `usedIn` text wraps in two-column tiles; the data was tuned around both, and a follow-up could let `usedIn` length feed the width demand.
- `FounderX` appears on the site only after it is pinned on the GitHub profile (up to six pins are read). Pushing the project files can also start those repositories' own CI and hosting auto-deploys: `SynthGraph` runs CI on every push to `main`, while the `FounderX` workflows ignore a root `portfolio.json`.

### Follow-up verification (live site, 2026-10-02, after the project files were pushed)

- On the owner's approval the four project files were pushed as plain fast-forwards to each repository's `main` (`SynthGraph` `fe0792e`, `ParkRabbit` `41e807d`, `Eber-app` `79ecb6b`, `FounderX` `0f75fb0`), followed by this repository (`5e7fe8c`). `FounderX` had already been pinned on the GitHub profile. ParkRabbit and FounderX printed a protected-branch notice and accepted the push through the owner's rule bypass; no history was rewritten. The pre-push guard verified owner identity and no Claude or Anthropic attribution on each push.
- CI passed for `5e7fe8c` and the Vercel production deployment succeeded. The live bundle embeds exactly the four pushed project revisions and the `5e7fe8c` portfolio revision, and contains no `Alex Morgan`, `PORTFOLIO_GH_TOKEN` or GitHub API host.
- In the embedded Chromium pane at 1440 px (simulated viewport) the live page lists the projects as SynthGraph, ParkRabbit, Eber, FounderX, shows 26 stack tiles in rows of 5/6/4/5/3/3 that fill the field, shows the month-precise experience periods, loads Inter, requests only its own origin, has no horizontal overflow and logged no console error. The earlier statement that the project files were not pushed describes the state at commit time. The authenticated Vercel sync did run on the new files, which is the first real-data confirmation of this content pass; the other widths and the overlays were not re-audited on the live site.

## 2026-10-02 — Restore structural scroll depth and render rich project case studies

### Context

The user reported two regressions/gaps and asked for both fixed: (1) the site had "lost" the sophisticated scroll
behavior from an earlier version — sections no longer settled in/receded as the user scrolled; and (2) pinned
repositories' `portfolio.json` files (confirmed live via SynthGraph, Eber-app and ParkRabbit) already carry rich
`caseStudyContent` (overview, context, role, constraints, technical decisions with rationale/alternatives, results,
learnings, structured visuals, links) that reaches the normalized data layer but was never rendered.

### Root cause 1 — motion regression

Git history (`c1e5452`, "Engineering Stack brick wall and focused motion refinement," 2026-10-02) deliberately
removed all `data-opacity` scroll keyframes from structural content layers (hero title/summary/meta, section
headers, project index/copy/meta, experience cells, about, service rows, contact), leaving only a one-time
non-reversing enter reveal, and `MOTION_SYSTEM.md` was updated at the time to document that as the intended policy
("content layers have no scroll-mapped opacity ... never fades back out with scroll position"). Decorative/ambient
layers (hero grid/art, scroll cue, project backdrops/art/overlay, contact grid) and the project-detail overlay's own
internals (`ProjectDetail`, `ArchitectureDiagram`) kept their original scroll-opacity the whole time — they were
explicitly out of scope for that pass — which is why the overlay still felt "layered" while the main page flow felt
flat. This was an intentional, documented prior decision, not an accidental bug; the user's request is an explicit,
informed reversal of it for the main page flow specifically.

### Root cause 2 — project-detail content gap

`ProjectDetail` (`src/App.tsx`) only ever read `project.narrative.*` and `project.implementation.*`. `project.caseStudy`
(populated by `normalizePortfolio.ts` from each pinned repository's `metadata.caseStudyContent`, validated by
`projectContentContract.ts`) was fully wired through sync → validation → normalization → `PortfolioStore`, confirmed
reaching the frontend's data layer intact, but no component ever read it — a data/UI mismatch, not a data-pipeline
bug. `ARCHITECTURE.md` already recorded this as a known boundary ("not yet rendered as new detail sections").

### Changed

- **`src/App.tsx`** — Motion: added 3-point `data-opacity` keyframes (and light `data-phase` staggering) to the
  structural `scroll-layer` elements in `Hero`, `SectionHeader`, `ProjectRow`, `Experience`, `About`, `Services`, and
  `Contact`. Every keyframe rests at full opacity (`1`) in the middle and never dips below a `0.2` floor, so a layer
  settles to full visibility as it centers and recedes — never disappears — as it scrolls past. This composes
  multiplicatively with the existing, unchanged one-time `--reveal-opacity` (`.scroll-layer{opacity:calc(var(--scene-opacity,1)*var(--reveal-opacity,1))}`
  in `index.css`, untouched): the reveal still gates *first* appearance exactly as before and never reverses or
  replays; the restored scene opacity is a second, independent layer on top of it. No new CSS, no new engine code,
  no new scheduler: the existing `useScrollSceneEngine`/`.scroll-layer` composition already supported this — the
  regression was purely missing JSX attributes. Travel distances (`data-x`/`data-y`), easing, damping, hover/cursor
  CSS, and reduced-motion handling are all unchanged.
  Project-detail content: extended `ProjectDetail` to additively render `project.caseStudy` inside the existing five
  `data-story-step` chapters when present — Overview/Context/Role in chapter 1 (header), richer constraints and a
  "Technical decisions" list (decision/rationale/alternatives/implementation/result/learning) in chapter 2 (alongside
  the unchanged `decision-grid`), architecture prose and structured visuals (all eight `CaseStudyVisual` kinds) in
  chapter 3 (alongside the unchanged `ArchitectureDiagram`), implementation notes in chapter 4, and
  results/metrics/links/learnings/links in chapter 5. New helper components: `CaseStudyParagraphs`, `CaseStudyField`,
  `CaseStudyDecision`, `CaseStudyResults`, `CaseStudyLinks`, `CaseStudyVisualBlock`. The five chapter anchors,
  `IntersectionObserver`, `ArchitectureDiagram`, `DetailOverlay` (portal, scroll lock, Close/Escape, focus
  restoration), and the narrative/implementation fallback are byte-for-byte unchanged; nothing renders for a project
  without `caseStudyContent`.
- **`src/app/domain/portfolioData.ts` / `src/app/application/portfolioContract.ts`** — added an optional
  `projectDetail.caseStudyLabels` field (overview, context, role, decisions, rationale, alternatives,
  implementationDetail, learnings, metrics, links, undocumentedResult) and its validator, following the existing
  pattern of data-driven UI chrome (`sectionLabels`, `decisionLabels`, etc.) rather than hardcoding new English
  strings in `App.tsx`. Omitting it suppresses the new sections entirely, so no document is broken by the addition.
- **`portfolio.json`, `fixtures/portfolio.fixture.json`** — populated `caseStudyLabels` with real values. Added a
  full rich `caseStudyContent` example to the dev fixture's `northstar` project (overview, context, role, two
  constraints, one technical decision with rationale+alternatives+implementation, one with a `not-documented` result,
  architecture prose + one `architecture-diagram` visual with 5 nodes/4 connections, implementation notes, two
  learnings, documented results with one metric, one link) so the new rendering path is exercised in development
  without needing GitHub credentials. `facility-importer`'s existing sparse/`not-documented` case study is unchanged
  and continues to exercise the minimal-data path.
- **`src/index.css`** — added `.cs-*` rules for the new case-study blocks (indentation, eyebrow labels, decision
  cards, alternatives list, metrics row, node/connection lists, code/terminal blocks, links), matching the existing
  dark-overlay palette and typography; no box-shadow, border-radius beyond existing circular uses, gradients, or
  bounce/elastic motion. Responsive fallback at the existing ≤800 px breakpoint (removes the 25% left margin, single-
  column node grid). No changes to any pre-existing selector.
- **`tests/stack-bricks.test.mjs`** — the two motion-policy tests encoding the prior "no scroll-opacity on content"
  rule were updated, not deleted: the opacity ban is replaced with a positive check that every structural
  `data-opacity` keyframe rests at `1` in the middle and never drops below `0.2`, so future work can't quietly widen
  the fade into something that reads as content disappearing. The travel/no-scale/no-rotate test is unchanged and
  still passes without modification (travel amounts were not changed).
- **`tests/content-architecture.test.mjs`** — fixed a latent bug the richer fixture data exposed: the fixture-identity
  audit assumed every project with `caseStudyContent` has a `results.note` (true only for a `not-documented` result);
  it now filters to entries that actually have one before auditing.

### Fixed

- Structural page content (outside the project-detail overlay) no longer stays at a flat, scroll-position-independent
  opacity after its one-time reveal; it now settles/recedes with scroll, matching the overlay's own motion language.
- `ProjectDetail` now actually surfaces `caseStudyContent` that was already reaching the normalized data layer.
- `.cs-constraints` and the `not-documented` branch of `CaseStudyResults` were initially missing the same `25%`
  left-margin treatment as their sibling case-study blocks, which visually collided with the fixed `.case-progress`
  rail (same pre-existing collision pattern already recorded for the base `decision-grid` at 1440 px) — caught during
  this change's own browser verification and corrected before completion, not shipped.

### Preserved

- Native scrolling, the single central `useScrollSceneEngine` scheduler, geometry caching, read→calculate→write
  batching, hover/cursor interactions across Projects/Experience/Stack/Services, existing easing
  (`cubic-bezier(0.16,1,0.3,1)`) and durations, the one-time non-reversing reveal system, responsive breakpoints
  (800 px layout / 600–1100 px engine strength), and reduced-motion behavior (the existing blanket
  `.scroll-layer{opacity:1!important}` rule neutralizes all new `data-opacity` automatically — no reduced-motion CSS
  was added or needed). Stack tiles deliberately were **not** given new scroll parallax: the brick wall is an
  intentionally flat, geometric layout (introduced in `c1e5452`, never had per-tile scroll motion), so this is
  restoration of depth that previously existed, not an invented addition to a system that never had it. The modal
  transition, chapter-scroll indicator, architecture-node activation, Close/Escape, body scroll lock, and focus
  restoration are all unchanged.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `pnpm exec tsc --noEmit --strict --skipLibCheck --target ES2022 --module nodenext --moduleResolution nodenext --allowImportingTsExtensions scripts/sync-github.ts scripts/portfolio-contract.ts`: passed.
- `node --experimental-strip-types --test tests/*.test.mjs`: 36 of 36 passed, 0 failed, 1 skipped (pre-existing,
  unrelated to this change), including the updated motion-policy tests and the built-bundle token/GitHub-host scan.
- `PORTFOLIO_DATA_MODE=fixture node --experimental-strip-types scripts/sync-github.ts && vite build`: succeeded
  (offline fixture build, same as CI; the real authenticated `sync:github`/production build was not run — no
  `PORTFOLIO_GH_TOKEN` in this environment).
- Browser verification (Playwright-driven Chromium against the local `vite dev` fixture server; **simulated input
  only, not a physical trackpad/mouse/touch device, and not the live site**): zero console/page errors across every
  pass below.
  - Motion: sampled `.hero-title` computed opacity across a full top-to-bottom scroll sweep (11 points) — varied
    0.30–0.91, confirming scroll-position depth is restored, and never dropped below the 0.2 floor. Opacity was
    exactly `1` at initial load (hero's `data-scene-origin="visible"` starts centered, as designed).
  - Project detail, rich case study (Northstar, fixture): opened via click, confirmed via DOM query — Overview block
    present, 2 technical decisions rendered (matching the fixture's 2), 5 architecture-diagram nodes rendered
    (matching the fixture's 5 nodes/4 connections), results block with 1 metric, 1 learnings block, 1 link. Escape
    closed the overlay (`.overlay.open` count returned to 0).
  - Project detail, no case study (Code Sentinel): 0 `cs-*` elements rendered, existing `decision-grid` narrative
    still renders — fallback path confirmed clean.
  - Project detail, sparse/`not-documented` case study (Facility Importer): rendered its data-driven
    `undocumentedResult`/`note` copy with correct `25%` indentation, matching its siblings.
  - Reduced motion (Playwright `reducedMotion: "reduce"` emulation): `.hero-title` opacity forced to `1` after
    scrolling, confirming the existing blanket override still neutralizes the new scroll-opacity with no additional
    code.
  - 390×844 px viewport: no horizontal overflow (`scrollWidth` ≤ `clientWidth`).
  - Visual review of screenshots at 1440 px confirmed the new case-study sections read as one continuous system with
    the existing dark-overlay typography (uppercase eyebrow labels, hairline dividers, muted/light text colors) — no
    box-shadow, gradient, rounded-corner, or bounce/elastic motion was introduced.
- **Not performed:** physical trackpad/mouse-wheel/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check (no
  push was made; this is a local source change only, pending the user's review before any deploy).

### Notes

- The motion-policy reversal is a deliberate, explicit, user-requested override of a prior session's own documented
  design decision (`c1e5452` / the "Motion hierarchy (2026-10-02)" principle in `MOTION_SYSTEM.md`), not a silent
  rewrite: both documents have been updated in place to record the current policy and why it changed, and this entry
  records the prior entry it supersedes rather than rewriting it.
  - The pre-existing `.case-progress` rail / first-decision-column overlap at 1440 px (recorded in the
    "Content pass" entry above) is unchanged and out of scope; the new case-study blocks were deliberately given the
    same `25%` indentation as `.about-layout`/`.architecture>div` to avoid worsening it, not to fix it.
- This change is local/uncommitted source only; no push, PR, or deployment was performed or requested.

## 2026-10-02 — Project case-study redesign: five-question chapter structure

### Context

Following a reference composition the user supplied (dominant statement, one-line definition, compact evidence row,
and a five-chapter progression each answering a specific question), the user asked for the project case-study
overlay to be restructured into a guided technical story, with the existing chapter rail elevated to a primary
wayfinding device, using only the existing `caseStudyContent` data model and without redesigning the rest of the
site. This directly follows the earlier same-day change that first rendered `caseStudyContent` at all.

### Changed

- **`src/App.tsx` (`ProjectDetail` and its case-study helper components)** — remapped which `caseStudyContent`
  fields render in which of the five existing, unchanged `data-story-step` chapters, so each chapter now answers one
  question instead of the Problem chapter carrying all four compact narrative fields plus the full technical-decision
  list:
  - **01 Overview**: added a data-driven two-up "evidence row" (project category and role, reusing existing
    `metadata.category`/`metadata.role`, captioned by new chrome labels) beneath the existing title/description, then
    `overview` (styled as a larger "lede" statement) and `role` prose. `context` moved out (see Problem).
  - **02 Problem**: the compact `decision-grid` now shows only its first two cells (Problem, Constraint) instead of
    all four — `context` (moved here from Overview) and the richer `constraints` list follow.
  - **03 Architecture**: the compact grid's third cell (Decision) now renders here as its own single-cell block,
    directly above the existing `ArchitectureDiagram`; `technicalDecisions` moved here from Problem (each decision's
    `rationale`/`alternatives`/`implementation`/`result`/`learning` stay together as one unit, rather than splitting
    a single decision's own implementation notes into the Implementation chapter).
  - **04 Implementation**: unchanged placement, `implementation` prose added as before.
  - **05 Result**: the compact grid's fourth cell (Result) is no longer rendered as a separate small cell — the
    chapter's existing large-statement `<p>{narrative.result}</p>` was already showing the identical text, so this
    removes a pre-existing duplication rather than any content. `results`/`learnings`/`links` unchanged placement.
  - `.decision-grid`'s CSS changed from a fixed 4-column grid to `repeat(auto-fit, minmax(240px,1fr))` so it renders
    correctly with 2 cells (Problem chapter), 1 cell (Architecture chapter), or 4 (any document that still puts them
    all in one place, e.g. if a future fixture does).
  - Added one new `projectDetail.caseStudyLabels` field, `category`, for the evidence row's caption (the existing
    `role` label is reused for its other tile) — same data-driven-chrome pattern as the eleven labels added earlier
    today, not hardcoded in `App.tsx`.
- **`src/index.css`** — `.case-progress` (the chapter rail) strengthened for clearer wayfinding: larger gap, 9px
  (was 8px) type, font-weight shift on the active item, longer/more opaque tick mark, 5px (was 4px) active shift —
  same mechanism, same 350ms primary-ease transition, still fixed/always-visible and still purely informational
  (not clickable). Added `.cs-evidence-row`/`.cs-evidence-value`/`.cs-evidence-label` (the new Overview tiles),
  `.cs-lede` (larger Overview statement type), and a subtle `:hover`/`:focus-within` border treatment on
  `.cs-nodes li` (the existing per-node responsibility list) for "architecture elements having subtle interaction
  where the data supports it." Added `data-scroll-layer`/`data-opacity`/`data-phase` to every new case-study block
  (evidence row, Overview prose, Problem's context+constraints, Architecture's decisions/visuals, Implementation's
  notes, Result's results/learnings/links), composed through the existing `.scroll-layer` opacity formula exactly
  like the chapter's pre-existing internals (`decision-grid` cells, `ArchitectureDiagram`, implementation/result
  blocks) — no new motion system, same engine, same easing.
- **`src/app/domain/portfolioData.ts` / `src/app/application/portfolioContract.ts`** — added the `category` field to
  the optional `caseStudyLabels` contract (validated, additive, no document is broken by its absence).
- **`portfolio.json`, `fixtures/portfolio.fixture.json`** — added the `category` label value.

### Fixed

- **Two indentation bugs caught during this change's own browser verification, before being considered done**: the
  new Overview evidence row and the Problem chapter's `context` field were initially missing the layout treatment
  that keeps case-study content clear of the fixed `.case-progress` rail (`grid-column:2` for the former, since
  `<header>` is a grid container unlike the other chapters; `margin-left:25%` for the latter, since `<section>`
  chapters are plain blocks) — both produced visible text overlap with the rail in a first-pass screenshot. Also
  fixed `.cs-links` (used by `caseStudy.links` in the Result chapter), which had the same indentation gap from the
  *earlier* same-day change and had gone uncaught then. Root-caused each to its exact DOM context (grid vs. block)
  rather than applying a blanket fix, and verified visually afterward. A new generic `.cs-indent` utility class
  centralizes this for future additions in a block context.

### Preserved

- The five `data-story-step` chapter anchors and their `IntersectionObserver` (unchanged `rootMargin`/`threshold`),
  `ArchitectureDiagram`'s hover/focus/click activation (verified still works after the restructure — clicking a
  node updates the active label and explanatory text exactly as before), `DetailOverlay`'s portal/body-scroll-lock/
  Close/Escape/focus-restoration, the narrative/implementation fallback for projects without `caseStudyContent`
  (byte-for-byte unchanged rendering, confirmed against both a dev-fixture project and the real Eber-app data, which
  has no `caseStudyContent`), responsive behavior (chapter rail hidden ≤800px per existing baseline, two-column
  evidence row reflows without a media-query override needed), and reduced-motion (the existing blanket
  `.scroll-layer{opacity:1!important}` rule neutralizes all new case-study motion automatically, confirmed by
  emulation). No change to the main page flow, the motion engine, or any system outside the project-detail overlay.

### Regression Testing

- `pnpm exec tsc --noEmit` and the strict build-script check: both passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 36 of 36 passed, 0 failed, 0 skipped.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Primary test case verification against the real SynthGraph and Eber-app data** (per this request): the dev
  fixture's `northstar`/`code-sentinel` entries were temporarily swapped for the exact real `portfolio.json`
  content from the `SynthGraph` and `Eber-app` pinned repositories (shared with this session earlier, not
  fabricated), verified interactively with Playwright-driven Chromium against the dev server, then the fixture was
  restored from a pre-swap backup (confirmed via `git diff` showing only the intended files changed). **Simulated
  input only, not physical devices, not the live site:**
  - Rail labels and active-chapter advancement: correct at every chapter (`01 OVERVIEW` → `05 RESULT`), confirmed
    the active item changes via the existing `IntersectionObserver` while scrolling, with no manual intervention.
  - SynthGraph (rich): evidence row showed "Data lineage platform" / "Builder & core maintainer" correctly
    captioned; Overview lede rendered; Problem chapter showed exactly 2 compact cells plus Context, zero technical
    decisions; Architecture chapter showed exactly 1 compact cell (Decision) plus all 4 of SynthGraph's real
    technical decisions and the 4-node/3-connection architecture diagram; clicking an architecture node updated its
    active state and label text correctly; Result chapter showed the documented results summary (0 metrics, matching
    SynthGraph's real data which has none), 3 links, and 4 learnings. Escape closed the overlay. Zero console errors.
  - Eber-app (no `caseStudyContent`): zero `cs-*` elements rendered; Problem/Architecture chapters still correctly
    show 2/1 compact cells from the unchanged narrative split. Zero console errors.
  - Keyboard focus: a real `Tab`-sequence (not scripted `.focus()`, which does not reliably trigger
    `:focus-visible` in Chromium) landed on an architecture-node button and showed the existing, unchanged 1px
    `:focus-visible` outline after its pre-existing 300ms transition completed.
  - Reduced-motion emulation: new case-study block opacity forced to 1 as expected.
  - 390px viewport: no horizontal overflow; evidence row reflows to two narrow columns correctly with no media query
    needed; chapter rail correctly hidden per existing ≤800px baseline.
- **Final confirmation pass against the actual (post-restore) fixture content**: Northstar (rich, from the earlier
  same-day change) showed 2 technical decisions correctly in the Architecture chapter; Facility Importer (sparse,
  pre-existing `not-documented` example) showed only its present fields (Problem/Constraint cells, one minimal
  technical decision, the data-driven "no verified outcome" note) with no empty-section headings for absent fields
  (no Overview block, no Architecture-detail block, no Learnings/Links blocks); Code Sentinel (no `caseStudyContent`
  at all) rendered zero `cs-*` elements. Zero console errors across all three.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- This is local/uncommitted-at-write-time source work (committed separately); no push, PR, or deployment is implied
  by this entry.
- The `caseStudyLabels` schema (eleven fields from the earlier same-day entry, one more here) is now used across
  all five chapters; a document that omits it continues to render the compact narrative/implementation fallback
  only, exactly as before either change.

## 2026-10-02 — Project-detail visual composition: premium editorial rework

### Context

The user supplied a detailed visual-composition specification (exact layout proportions, a full typography scale,
per-chapter content rules, a vertical-rhythm directive, and a repeated "no generic SaaS cards" constraint) asking
that the project-detail/case-study UI — structurally correct after the same-day chapter-remapping change above, but
"still too document-like" — be refined into a premium editorial technical walkthrough consistent with the main
portfolio, using only the existing `ProjectDetail` system, data contracts, and motion engine, and explicitly scoped
to the project-detail experience only.

### Changed

- **`src/App.tsx` (`ProjectDetail` and its helpers)** — restructured the component's DOM rather than its data
  mapping (which was already correct from the prior entry):
  - Split the overlay into a `.detail-intro` header (kicker/title/summary/meta — the "orientation screen", no
    overview prose dumped here) and a `.detail-body` CSS Grid pairing the chapter rail with `.detail-chapters`.
  - The chapter rail (`.case-progress`) changed from viewport-pinned `position:fixed` to a `position:sticky` grid
    column. This was a structural fix, not a styling tweak: every prior round's rail/content-collision bugs were a
    direct consequence of a fixed-position rail needing ad-hoc `margin-left`/`grid-column` compensation on every new
    content block; a sticky grid column cannot overlap its sibling column, eliminating the whole bug class.
  - Added `CaseStudyDiagram`, a new interactive component for graph-shaped `CaseStudyVisual`s (`architecture-diagram`,
    `request-flow`, `data-flow`, `component-map`, `deployment-topology`): hover/focus/click a node to invert it, mute
    unrelated nodes, highlight its connections, and reveal its `responsibility` text — the same interaction pattern
    `ArchitectureDiagram` already used, extended to case-study-authored graphs rather than duplicated as a competing
    mechanism. `CaseStudyVisualBlock` now delegates graph-kind visuals to it and keeps its existing static rendering
    for the other three visual kinds (code/terminal excerpt, UI evidence, sequence flow).
  - Added `TechnicalSurface` (a thin-ruled list, not a card) and `EvidenceGrid` (a non-card grid of short claims,
    splitting a leading numeral/stat from its caption when present, e.g. `"230+"` / `"automated tests gated by
    CI/CD"`, otherwise rendering plain body text) — both newly consuming `project.metadata.stack` and
    `project.metadata.highlights`, fields `ProjectDetail` had never rendered before despite already being validated,
    normalized, and present on every project. Both render whenever `caseStudyLabels` is present, independent of
    whether a project supplies `caseStudyContent`, so this elevates every project's fallback experience, not only
    documented ones — see Notes.
  - Restyled `CaseStudyDecision` with a numbered column (`01 DECISION` / why / alternative / chosen, per the user's
    spec) and **moved the full `technicalDecisions` list from the Architecture chapter to Implementation**, so "what
    was engineered" and "why each technical choice was made" live together, per the user's explicit instruction.
  - Rebuilt chapter content per the spec: Overview keeps its evidence row; Problem now states `narrative.problem`
    and splits `context`/`constraints` into a two-column row (`.cs-split-row`, collapsing to one column via
    `:has(>:only-child)` when only one side has content); Architecture states `narrative.decision` inline above the
    diagrams; Implementation gained the Technical Surface and the relocated decisions list; Result gained the
    evidence grid above the existing results/learnings/links.
  - Added a new `caseStudyLabels.questions` (five-tuple) field, rendered as a small per-chapter prompt
    (`cs.questions[n]`) beneath each chapter label — purely data-driven chrome, same pattern as every other label in
    this object.
- **`src/index.css`** — full rewrite of the project-detail section to the user's typography/spacing scale: modal
  width `min(1180px, calc(100vw - 48px))`, 48px side padding, chapter titles/statements on a `clamp()` scale,
  11px/10px rail type, 1px rules in place of card borders throughout (`.cs-split-row`, `.cs-decisions`,
  `.cs-surface`, `.cs-evidence-grid` all use thin top/left/right rules and whitespace, never `border-radius` or a
  filled card background), and the explicit chapter/section vertical-rhythm values from the spec. Rewrote the
  `≤800px` responsive block for this section: the chapter rail changes from `display:none` to a horizontal,
  sticky, horizontally-scrollable indicator (`flex-direction:row;overflow-x:auto`) per the spec's explicit
  instruction not to simply hide it on mobile; `.detail-body` collapses to a single column; the split row, evidence
  grid, and decision units collapse to one column/stacked; diagram node flows reflow vertically. A separate,
  already-dead `≤800px` block further down the stylesheet (referencing classes removed by the DOM restructure) was
  consolidated into the new one rather than left as an orphaned duplicate.
- Motion: every new/restructured block reuses the existing `.scroll-layer`/`data-scroll-layer`/`data-y`/
  `data-opacity`/`data-phase` composition and the engine's existing easing — no new animation system, no per-word
  or per-paragraph motion. Stagger ordering (label → statement → body → evidence) follows the existing per-element
  `data-phase` offsets used throughout `ProjectDetail` already; this change did not introduce a new stagger
  mechanism, only applied the existing one to the restructured blocks.

### Fixed

- **Possible duplicate-label bug, caught during this change's own final review (before being considered done):**
  the Architecture chapter's `<p className="chapter-label">` was reading `detail.sectionLabels[2]` — the same index
  Implementation uses — instead of `sectionLabels[1]`, so both chapters would have displayed "03 / Technical
  implementation" as their label. Root-caused by re-reading the actual chapter JSX rather than assuming the prior
  summary's description was correct, fixed to `sectionLabels[1]`, and reverified in-browser (see Regression
  Testing) that Architecture now shows "02 / System architecture" and Implementation shows "03 / Technical
  implementation" as two visually distinct labels.
- **CSS selector collision caught by visual screenshot review, not automated assertions:** `.cs-evidence-grid span`
  was broad enough to also style `EvidenceGrid`'s plain-sentence fallback span (used when a highlight has no leading
  numeral), rendering full sentences as tiny uppercase caption text instead of normal readable body copy. Fixed by
  giving the caption its own `cs-evidence-caption` class and scoping the CSS selector to it specifically, leaving
  the plain-sentence span's own, separate styling untouched. This was not caught by the Playwright script's element-
  count assertions, only by reading the resulting screenshot.

### Preserved

- The existing modal lifecycle (`DetailOverlay` portal, body-scroll lock, Close/Escape, focus save-and-restore),
  the five `data-story-step` anchors and their `IntersectionObserver`-driven chapter indicator, `ArchitectureDiagram`
  itself (unchanged, not replaced by `CaseStudyDiagram`), the fallback rendering for projects without
  `caseStudyContent`, reduced-motion behavior (the existing blanket `.scroll-layer{opacity:1!important}` rule still
  neutralizes every new block's motion automatically), and keyboard/focus behavior. No change to the main page,
  motion engine, or any system outside the project-detail overlay, per the user's explicit scope boundary.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors (checked both before and after the Architecture-label fix above).
- `node --experimental-strip-types --test tests/*.test.mjs`: 36 of 36 passed, 0 failed.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded (run after the Architecture-
  label fix and after the fixture was restored to its real, non-swapped content).
- **Verification against real SynthGraph data, then real Eber-app data, then a fallback project, per the user's
  explicit request order.** The dev fixture's `northstar`/`code-sentinel` entries were temporarily swapped for the
  real `portfolio.json` content from the `SynthGraph` and `Eber-app` pinned repositories (the same source used for
  the prior entry's verification, not fabricated), verified interactively with Playwright-driven Chromium against
  the dev server, then the fixture was restored from a pre-swap backup (confirmed via `git diff` showing only the
  intended `caseStudyLabels` schema additions remained changed). **Simulated input only, not physical devices, not
  the live site:**
  - SynthGraph (rich): rail item count and active-item text correct at open; evidence row showed the real category/
    role values; Overview statement rendered; Problem chapter showed exactly 2 split columns (context, constraints);
    Architecture chapter showed 4 `CaseStudyDiagram` nodes and confirmed **zero** `.cs-decision` elements present
    (the relocation away from this chapter); hovering a diagram node produced the `active` class, muted its
    unrelated siblings, lit its connections, and showed its responsibility text; Implementation chapter showed 7
    Technical Surface items (SynthGraph's real stack) and 4 technical decisions (the relocated list); Result chapter
    showed 5 evidence-grid tiles (SynthGraph's real highlights) with the rail's active item correctly advanced to
    "05 RESULT"; Escape closed the overlay; zero console errors.
  - Eber-app (no `caseStudyContent`): zero console errors; fallback statement (`metadata.description`) rendered
    correctly; screenshot-reviewed and confirmed clean (title/summary/meta/diagram render with no stray `cs-*`
    content).
  - 390px mobile (SynthGraph): no horizontal overflow; the chapter rail is now visible as a horizontal sticky
    indicator (previously hidden) — confirmed both by an `isVisible()` check and by screenshot, including a
    mid-scroll screenshot showing the architecture diagram's node flow correctly reflowed to a vertical column with
    `↓` connectors between stacked nodes, and the rail's active state correctly reading "03 ARCHITECTURE"; zero
    console errors.
  - Keyboard focus: a real `Tab`-sequence (not scripted `.focus()`, which does not reliably trigger `:focus-visible`
    in Chromium) landed on a `CaseStudyDiagram` node button and showed a non-`none` `:focus-visible` outline after
    its existing CSS transition completed.
  - Reduced-motion emulation: `.cs-decisions` opacity forced to 1 as expected, confirming the existing blanket
    override still neutralizes the relocated decisions list's motion.
  - **Final confirmation pass against the actual (post-restore, non-swapped) dev fixture**, run after the
    Architecture-label fix: opened Northstar (the fixture's richest project), confirmed the Architecture chapter's
    label now reads "02 / System architecture" and the Implementation chapter's reads "03 / Technical
    implementation" — two distinct strings, where before the fix both would have read the Implementation value;
    confirmed Escape-close and zero console errors; screenshot-reviewed the fallback intro rendering.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured frame-rate
  or performance recording, the real authenticated GitHub sync/production build, and a live-site check. The
  dev-fixture projects (Northstar, Code Sentinel, Facility Importer, VC Brain) have no `caseStudyContent` of their
  own, so this round's rich-content verification relied on the temporarily-swapped real repository data rather than
  the shipped fixture; the shipped fixture was only used to confirm the fallback path and the label fix.

### Notes

- **Design decision surfaced for confirmation, not assumed:** Technical Surface and the evidence grid are gated on
  the document-level `caseStudyLabels` being present, not on a project's own `caseStudyContent`. This means they
  render for every project that has baseline `metadata.stack`/`metadata.highlights` values, including projects with
  no case-study document at all (verified against Eber-app above, which has `caseStudyContent` undefined but would
  still show these two blocks if its metadata carried stack/highlights values). This was a deliberate reading of the
  user's "whenever the JSON contains a concrete implementation fact, prefer a visual/evidence treatment" instruction
  — applied to the baseline metadata every project already has, not only to rich case studies — but it is called out
  here explicitly in case the intent was for these to stay scoped to documented case studies only.

## 2026-10-02 — Content: sharper hero/section copy, narrative depth for Experience and Capabilities

### Context

The user flagged that the site's copy was too generic in places (the hero statement described an animation style,
not an engineer) and, separately, that the Experience and Capabilities detail overlays were too brief —
resume-bullet sentences rather than a portfolio actually "speaking about" the work. Two rounds of user-directed
copy/content work, both scoped to `portfolio.json` and (for the second round) the minimum additive UI needed to
hold the extra content without breaking the existing display-text typography.

### Changed

- **`portfolio.json` — copy only (no schema change)**: `person.statement` (hero) and `sections.experience.title`
  rewritten to be concrete claims instead of generic/vague phrasing — see Notes for the exact before/after text.
  `sections.projects/stack/about` titles were reviewed and intentionally left unchanged (already specific).
- **`src/app/domain/portfolioData.ts`, `src/app/application/portfolioContract.ts`**: added an optional
  `story?: { paragraphs: readonly string[] }` field to both `Experience` and `Capability`, reusing the same
  "array of paragraph strings" shape the `CaseStudySection` type already established for project case studies —
  no new validation pattern, just the existing one applied to two more content types. Fully additive and optional;
  an entry without `story` renders exactly as before.
- **`src/App.tsx`**: both `.simple-detail` overlay templates (Experience and Capability/Service detail) now
  conditionally render `selected.story.paragraphs` as a new `.simple-detail-story` block beneath the existing lede
  `description` paragraph and its divider.
- **`src/index.css`**: added `.simple-detail-story` at 17px/1.6 line-height (mobile: 16px) — the same supporting-body
  typography already used by `.chapter-explanation` in the project-detail chapters, not a new scale. Changed
  `.simple-detail p` to `.simple-detail>p` (and the mobile override to match) so the giant display-text rule
  (`clamp(20px,2.5vw,38px)`) only ever applies to the top-level lede paragraph and cannot accidentally catch the
  new nested story paragraphs through cascade order.
- **`portfolio.json` — content**: `description` on all three `experience` entries and all five `services` entries
  was tightened to a single punchy lede sentence (previously 1–2 dense compound sentences sized for giant display
  text); the material that previously made those sentences long was moved into 2–3 new `story.paragraphs` per
  entry — real narrative (context/why, the actual decisions made, outcome in human terms), not more resume bullets.

### Fixed

- N/A — no defect; this is a content and small additive-schema change.

### Preserved

- `DetailOverlay`'s full lifecycle (portal, scroll lock, Escape, focus save/restore) — untouched; only the content
  markup inside two existing `.simple-detail` templates changed. No motion was added to `.simple-detail` (it was
  static before this change and remains static; the new story paragraphs are plain content, not scroll-layers,
  matching the existing precedent of everything else in this template). Every `Experience`/`Capability` entry
  without `story` (none currently, but the field is optional for future entries) renders identically to before.
  `fixtures/portfolio.fixture.json` (the separate "Alex Morgan" synthetic dev identity) was not touched — confirmed
  via `git diff` showing no residual change after the temporary verification swap described below was reverted.

### Regression Testing

- `node -e "JSON.parse(...)"` and the project's own `validatePortfolioDocument` run directly against the edited
  `portfolio.json`: both passed, confirming the new optional `story` field validates under the extended contract.
- `pnpm exec tsc --noEmit`: passed, no errors (checked after the schema/component extension and again after the
  final content edit).
- `node --experimental-strip-types --test tests/*.test.mjs`: 36 of 36 passed, 0 failed.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded, after the fixture was restored
  to its original (non-swapped) content.
- **Browser verification, Playwright-driven Chromium against the dev server**: the dev fixture's `experience` and
  `services` arrays were temporarily swapped for the real, edited `portfolio.json` content (backed up first,
  restored after — confirmed via `git diff` showing zero residual change to the fixture), since the fixture's
  own synthetic entries have no `story` content of their own and dev mode cannot reach the real document without a
  live GitHub token. **Simulated input only, not physical devices, not the live site:**
  - Opened the HFT Stuttgart and Letstream experience entries and the Full-stack Development capability: each
    showed exactly the expected paragraph count (3, 3, and 2 respectively) in the new `.simple-detail-story` block,
    below the shortened lede and the existing divider line.
  - Measured computed `font-size` directly: the lede paragraph rendered at 36px, the new story paragraphs at 17px —
    confirming the CSS selector change (`.simple-detail>p` vs `.simple-detail-story p`) correctly separates the two
    without a cascade collision.
  - Screenshot-reviewed (not just element-count-asserted) both an Experience entry and a Capability entry: the
    layout reads as a lede statement, a thin rule, then readable narrative paragraphs — not a wall of giant text.
  - 390px mobile: no horizontal overflow; the story block renders at 16px and remains readable; screenshot-reviewed.
  - Reduced-motion emulation: the story block is visible immediately (it was never animated, so there was nothing
    to neutralize); Escape still closes the overlay correctly.
  - Zero console errors across desktop, mobile, and reduced-motion passes.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, the real
  authenticated GitHub sync/production build, and a live-site check. Keyboard-focus/`:focus-visible` was not
  re-verified this round since no focusable element was added or changed (the story block is plain `<p>` content,
  not an interactive control).

### Notes

- Hero statement: `"Building software\nwith clarity,\ndepth & motion."` → `"I build software\nthat ships to\nproduction, not demos."`
- Experience section title: `"Building at the intersection of product and systems."` → `"Measurable impact, every role."`
- This round's work was explicitly scoped by the user to `portfolio.json`; the `story` field and its rendering
  were added as the minimum additive UI change needed to hold real narrative depth without breaking the existing
  giant-display-text typography those two overlay templates were built around — confirmed with the user before
  implementing, since it touched code beyond pure content editing.
- `about.description` (the homepage About section's own single big statement) was deliberately left unchanged in
  this round — it's a different, always-visible main-page layout system with a larger blast radius than an
  opt-in detail overlay, not the system the user's example was about. Flagged to the user as a possible separate
  follow-up rather than bundled into this change.

## 2026-10-02 — Experience: scroll-stepped sticky timeline (replaces the row list)

### Context

The user supplied a detailed specification replacing the Experience section's three-row list with a scroll-driven
sticky composition: a vertical year selector (left) paired with the currently active entry's content (right),
advancing forward/backward through the data as the user scrolls, pinned while the section is traversed and releasing
cleanly afterward. The spec was explicit that this must reuse native scrolling (no custom wheel handling, no
third-party scroll library) and the site's existing motion system rather than introduce a new one, must stay fully
data-driven (no portfolio-specific branching), and must transform — not merely shrink — into a tap-driven layout on
mobile. This is a main-page layout/interaction change, not an overlay, so it was treated as a protected-system change
per `AGENTS.md`/`CHANGE_PROTOCOL.md`: the affected system, necessity, regression risks, and test plan were stated to
the user before implementation began.

### Changed

- **`src/App.tsx`** — removed the `.experience-row`/`.experience-list` row-list markup entirely and replaced it with:
  - `Experience`: owns `activeIndex` state and a `trackRef`. A `useEffect` installs one `IntersectionObserver`
    (`rootMargin:"-50% 0px -50%"`, `threshold:0`, root = main viewport) over one marker `<div>` per entry
    (`[data-experience-step]`), setting `activeIndex` to whichever marker's box is crossing the exact vertical
    center. This is the same technique `ProjectDetail`'s existing chapter-progress observer already uses, applied to
    the main page instead of a nested overlay scroller, not a new mechanism.
  - The pin itself reuses Hero's own "tall track + `position:sticky` inner panel" structure: `.experience-track`
    gets an explicit `height: entries.length * 100svh` (Hero's `height:135svh` generalized to a data-driven count),
    with `.experience-sticky` as a normal `position:sticky;top:0;height:100svh` child.
  - `experienceStartYear(period)`: a generic `/\d{4}/.exec(period)?.[0]` helper derives each entry's selector label
    from its existing `period` string — no `if (company === ...)` branching, no new year field.
  - `ExperiencePanel`: renders the active entry's period/company/role/tech/description/highlights and a "Read full
    story" button. Plays one enter transition (`is-entered` class, toggled via a single `requestAnimationFrame`
    tick) each time the active entry's `id` changes; the first render is never animated in, so there is no
    first-paint flash.
  - A year button's `onClick` calls `jumpTo(index)`, which calls that index's step marker's own
    `scrollIntoView({block:"center"})` (native programmatic scrolling, the same category of mechanism Navigation's
    hash links already use) rather than setting `activeIndex` directly — see Fixed, below, for why.
  - The existing `DetailOverlay` + `.simple-detail` (+ `.simple-detail-story`, from the previous same-day entry) is
    unchanged and untouched; it is now opened from `ExperiencePanel`'s "Read full story" button instead of from a
    row click, but renders the identical record.
- **`src/index.css`** — removed the now-dead `.experience-list`/`.experience-row` rules (including their entries in
  the shared `.reveal` selector lists) and added the new section's styling: `.experience-track`/`.experience-steps`/
  `.experience-sticky`/`.experience-grid`/`.experience-selector` (desktop: 30/70 column split, thin rule divider,
  no cards/shadows/radii anywhere in this block); `.experience-years-window`/`.experience-years`/`.experience-year`
  (the sliding year rail: fixed hairlines mark the active slot, years translate behind them via
  `transform:translateY(calc((1 - var(--active-index)) * var(--year-row)))`, a React-state-driven custom property in
  the same `style={{"--x":...}}` idiom `.stack-tile` already uses — not a `data-scroll-layer`); `.experience-panel`
  and its children (lede-then-body typography matching the rest of the site's scale, a thin-ruled highlights row,
  the "Read full story" link). Added a `≤800px` override (`.experience-steps{display:none}`,
  `.experience-track{height:auto}`, `.experience-sticky{position:relative}`, selector flattened to a horizontal tap
  row) and a `prefers-reduced-motion` override mirroring the existing `.hero,.contact{height:auto}
  .hero-sticky,.contact-sticky{position:relative}` convention exactly, plus `.experience-panel{opacity:1!important;
  transform:none!important}` so an entry can never rest hidden.
- **`src/app/domain/portfolioData.ts`, `src/app/application/portfolioContract.ts`** — added an optional
  `highlights?: readonly string[]` to `Experience` (modeled directly on `metadata.highlights`'s existing shape on
  Projects) and three new required `labels` strings (`experienceTimelineAria`, `experienceScrollHint`,
  `experienceExpand`) for the selector's accessible group label, its "scroll to change year" hint, and the
  "Read full story" button text — all data-driven chrome, none hardcoded in `App.tsx`.
- **`portfolio.json`** — added real `highlights` to all three experience entries, restructured from facts already
  present in each entry's existing `description`/`story` prose (e.g. HFT Stuttgart: "200+ records processed", "10+
  buildings covered", "100% test suite passing" — all already stated in that entry's prose, not new claims), and the
  three new label values. **`fixtures/portfolio.fixture.json`** — added the same three required label values only
  (its own synthetic "Alex Morgan" experience entries are untouched).
- **`tests/stack-bricks.test.mjs`** — updated the reveal-system assertion that previously checked for
  `.experience-row.reveal` in the stylesheet: Experience no longer participates in the shared one-time `.reveal`
  system at all (it has its own discrete-step transition system instead), so the assertion now checks for
  `.experience-panel.is-entered` in its place, with a comment explaining why.

### Fixed

- **Click-to-jump bug, found during this change's own browser verification (not shipped, caught before being
  considered done):** a year button's `onClick` initially called `setActiveIndex(index)` directly. Since clicking a
  button does not change scroll position, the still-active `IntersectionObserver` would immediately see its
  previous marker still centered on its next callback and revert `activeIndex` right back — the click and the
  observer were fighting over the same state, with the observer always winning. Root-caused precisely (scroll
  position and React state had diverged) and fixed by making the click scroll to the corresponding marker instead
  of setting state directly, so the observer's next check agrees with the click. Verified both a fresh-page click
  sequence and keyboard activation land on the correct entry after this fix.

### Preserved

- `DetailOverlay`'s full lifecycle (portal, body-scroll lock, Escape, focus save/restore) and the "Read full story"
  deep-reading experience (including `story.paragraphs`, added the same day) — unchanged, only re-triggered from new
  UI. No `data-scroll-scene`/`data-scroll-layer` was added anywhere in the new Experience markup, so the shared
  continuous scroll-scene engine (`useScrollSceneEngine`) gained zero new responsibility and cannot compete with the
  new discrete-step system for the same transform — confirmed by design, not merely by absence of visible bugs.
  Projects, Stack, Services, Contact, Navigation, global typography/color tokens, the cursor system, and document
  scroll progress were not touched; `git diff --stat` confirms the change is scoped to Experience's own code paths
  plus the one shared `.reveal` selector list edit.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors (checked after the component rewrite, again after the click-jump fix).
- `node --experimental-strip-types --test tests/*.test.mjs`: 36 of 36 passed (one assertion updated as described
  above to match the intentional removal of `.experience-row` from the shared reveal system; no other test needed
  changes).
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Browser verification, Playwright-driven Chromium against the dev server**, using the same temporary-fixture-swap
  methodology as the two preceding same-day entries (the dev fixture's `experience`/`labels`/`sections.experience`
  were swapped for the real, edited `portfolio.json` content, backed up first, restored after — confirmed via
  `git diff` showing only the three new required label values remained changed in the fixture).
  **Simulated input only, not physical devices, not the live site:**
  - Fine-grained scroll-down (120px wheel steps, state captured after each) showed exactly the three expected
    discrete states in order: `2026/HFT Stuttgart → 2024/Letstream → 2023/Elluminati Ventures`. Scrolling back up the
    same way showed the exact reverse sequence. No intermediate state was skipped or repeated.
  - Sticky release: after scrolling to the document's end, `.experience-sticky`'s `getBoundingClientRect().top` was
    far from `0` (confirmed off-screen/unpinned), and the page reached its true scroll-height bottom via native
    scrolling (re-verified with a longer wait after an initial 400ms-timeout false negative turned out to be a test
    harness timing artifact from the site's own global `scroll-behavior:smooth`, not an app bug).
  - Click-to-jump: clicking each of the three year buttons from a fresh page load correctly jumped to that entry
    (post-fix; pre-fix this reverted to the first entry, see Fixed above) — including visual confirmation via
    screenshot that the selector rail, fixed hairlines, and panel content all updated together.
  - The "Read full story" button opened the existing detail overlay with the correct employer's `story.paragraphs`
    (3 paragraphs for the tested entry) and closed correctly on Escape.
  - Highlights rendered (3 items) for the entry tested.
  - 390px mobile: no horizontal overflow; `.experience-sticky` computed `position: relative` (sticky disabled);
    tapping the second year switched the panel to the correct entry (Letstream); screenshot-reviewed and confirmed
    the horizontal year row with the active year bold/underlined, matching the spec's mobile intent.
  - Keyboard: a real `Tab`-sequence landed on the first year button with a non-`none` `:focus-visible` outline.
  - Reduced motion: `.experience-track` height collapsed to its natural (non-`Nx100vh`) auto height, `.experience-
    sticky` computed `position: relative`, and `.experience-panel` opacity stayed `1` both at rest and immediately
    after switching the active entry via a year click — confirming an entry can never be caught mid-transition at
    reduced opacity.
  - Zero console errors across every pass (desktop scroll sequence, click-jump, keyboard, mobile, reduced motion).
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured frame-rate
  or performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- `highlights` is new, optional, and additive to the `Experience` type; an entry that omits it renders identically
  minus that one row (no empty block). All three real entries currently supply it.
- The former `.experience-row` hover/reveal system (background lighten, horizontal content offset, arrow reveal) no
  longer exists — the whole interaction model changed from "a list of independently-revealing hoverable rows" to
  "one continuous pinned instrument," per the user's explicit spec. `STABILITY_CONTRACT.md`'s Experience clause was
  updated to describe the new contract (what must now be preserved going forward) rather than the old one;
  `STABLE_BASELINE.md` was deliberately left untouched, since it is an explicitly frozen historical snapshot of a
  specific past commit, not a living description of current behavior.

## 2026-10-02 — Content: real LinkedIn-sourced detail for Experience and the engineering stack

### Context

The user shared their actual LinkedIn experience entries (bullet points and per-role skill lists) for all three
roles and asked that this real detail replace the earlier, less complete `story`/`highlights`/`description` content
written from the original resume bullets alone, and that the richer per-role skill lists also populate the
`technologies` (engineering stack) section. Content-only, no schema or component change — the fields involved
(`description`, `story.paragraphs`, `highlights`, `tech`, `technologies[].items`) all already existed from the two
preceding same-day entries.

### Changed

- **`portfolio.json` — `experience`**:
  - **HFT Stuttgart**: `description`/`story.paragraphs` rewritten to include the two platforms actually integrated
    (WebUntis via a SOAP/WSDL client built with Zeep, and an authenticated HISinOne API client) — previously
    described only as "a Python automation tool" without naming what it talked to. `tech` updated to
    `"Python · SOAP/WSDL · Automated testing (pytest)"`. `highlights` unchanged (still accurate).
  - **Letstream**: `story.paragraphs` gained a previously-missing fact — a 30% server-overhead reduction via
    debounce techniques and disciplined Angular lifecycle management (`OnInit`/`OnDestroy`) — added as a new 4th
    `highlights` entry (`"30% less server overhead"`) alongside the existing three. `tech` updated to
    `"Angular · RxJS · GraphQL"` (RxJS was a real, newly-surfaced detail of the rebuild).
  - **Elluminati Ventures**: `description`/`story.paragraphs` corrected and expanded. The previous version said "I
    owned the backend," implying someone else built the frontend; the real scope was full-stack — the Angular 18
    frontend (Google Maps tracking, WebSocket live updates, Stripe) *and* the Node.js/Express/MongoDB backend (ride
    lifecycle, dynamic pricing, invoicing), plus REST APIs tested in Postman and multi-channel notifications
    (Twilio SMS, Nodemailer, browser push). `story.paragraphs` grew from 3 to 4 paragraphs to hold this without
    cramming frontend and backend into one. `highlights` and `tech` left unchanged (still accurate, already concise).
- **`portfolio.json` — `technologies`**: added 7 new concrete technologies surfaced by the real per-role skill
  lists, each attributed to the correct employer via `usedIn` (never fabricated — every addition is a real,
  specific technology named in the shared skill lists, not a LinkedIn soft-skill tag like "Cross-team
  Collaboration" or "Software Design", which were deliberately excluded as non-technologies): `PrimeNG` and
  `Google Maps API` (Letstream), `SOAP/WSDL` and `Authentication systems` (HFT Stuttgart), `Twilio`, `Redis`, and
  `Kubernetes` (Eber/Elluminati). Also extended three existing entries' `usedIn` with employers now confirmed to
  have used them: `RxJS` → `+ Letstream`, `Pytest` → `+ HFT Stuttgart`, `CI / CD` → `+ Eber`.

### Fixed

- **Brick-wall seam-stagger regression, caught by the existing `tests/stack-bricks.test.mjs` real-data check (not
  shipped — caught before being considered done):** adding the 7 new technologies shifted row boundaries in the
  stack grid such that rows 5 and 6 (at the `lg`/12-column breakpoint) landed on the same internal seam position,
  which the existing test explicitly forbids for the real data (`ARCHITECTURE.md`'s own authoring note already
  warned "order inside a category can also matter for seam stagger"). Rather than weaken the test, the new
  `Engineering` group items were reordered (`Kubernetes` moved next to `CI / CD`, `Authentication systems` moved
  to the end) — same items, same `usedIn` values, different sequence — found via an exhaustive search over orderings
  of just that group, verified to produce zero aligned seams at both the `lg` and `md` breakpoints.

### Preserved

- No code, schema, or test file changed — this is `portfolio.json` data only (confirmed via `git status`: the only
  modified file in this round). The `fixtures/portfolio.fixture.json` synthetic identity was not touched (confirmed
  restored byte-for-byte via `git diff` after the temporary verification swap described below).

### Regression Testing

- `node -e "JSON.parse(...)"` and the project's own `validatePortfolioDocument`: both passed against the edited
  `portfolio.json`.
- `pnpm exec tsc --noEmit`: passed (no TypeScript surface changed by this round, checked anyway).
- `node --experimental-strip-types --test tests/*.test.mjs`: initially 35/36 (the brick-wall seam-stagger check
  failed, see Fixed above); 36/36 after the reorder fix.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Browser verification, Playwright-driven Chromium against the dev server**, using the same temporary-fixture-
  swap methodology as the three preceding same-day entries (`experience`, `technologies`, `labels`, and
  `sections.experience` swapped in from the real, edited `portfolio.json`; backed up first, restored after —
  confirmed via `git diff` showing zero residual change to the fixture). **Simulated input only, not physical
  devices, not the live site:**
  - Elluminati's full-story overlay showed all 4 paragraphs (frontend, then backend, then notifications/admin),
    screenshot-reviewed for correct wrapping and no overflow.
  - Letstream's panel showed all 4 highlights wrapping cleanly to two rows at 1440px, no overflow.
  - The stack grid rendered all 33 tiles (26 original + 7 new) with no horizontal overflow; the pre-existing
    hover/focus "category ↔ used-in" opacity crossfade was re-verified still correct on one of the new tiles
    (`SOAP/WSDL`) after an initial false alarm from a screenshot taken with a stale cursor position from a prior
    action, root-caused via direct `getComputedStyle` opacity checks rather than assumed to be a bug.
  - Zero console errors across every pass.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, the real
  authenticated GitHub sync/production build, and a live-site check.

### Notes

- The LinkedIn skill lists included many non-technology competency tags (e.g. "Cross-team Collaboration," "Software
  Design," "Testing & data integrity," "Product Design," "Parallel Computing," "Web Caching," "Payment Gateways"
  already covered by the existing `Stripe` entry). These were deliberately not added to `technologies`, which is
  specifically a grid of concrete tools/frameworks/protocols, not a general competency list — consistent with the
  existing curated entries already there.

## 2026-10-02 — Fix: capability rows permanently disappearing after selection

### Context

The user reported that clicking a capability in the Services section could make its row permanently vanish from the
visible list (stuck invisible) while the row remained fully clickable and the section still behaved as if a detail
was active. Investigated and root-caused before any fix was attempted, per the user's explicit request.

### Fixed

- **Root cause**: the shared reveal system (`useParallaxEngine.ts`) marks an element as revealed with a raw,
  imperative `entry.target.classList.add("is-visible")` — a direct DOM mutation entirely outside React's own
  tracking of that element's `className`. `.service-row`'s `className` used to be built from a template literal
  with a conditional segment (`` `service-row reveal${selected?.id === service.id ? " is-selected" : ""}` ``). The
  moment a row's `is-selected` suffix flipped (on click, and again on close), React saw that the className *string*
  it had last rendered for that specific row had changed, and issued a real `element.className = "..."` write —
  which replaces the live DOM node's entire class list, including whatever the engine had added imperatively and
  React never knew about. Because the reveal `IntersectionObserver` calls `reveals.unobserve(entry.target)` after
  firing once — a deliberate "a reveal must never be reversed" invariant — it never re-fires to restore the class,
  so the row was left permanently matching `.service-row.reveal{opacity:0}`: invisible, but with every click
  handler, hover rule and focus behavior still fully attached, which is exactly why it stayed interactive. This
  only affected Services/Capabilities because `.service-row` was the only `.reveal`-classed element anywhere in the
  codebase whose `className` string was ever recomputed after mount for a reason unrelated to the reveal state
  itself (confirmed by inspection: `ProjectRow`'s and `.stack-tile`'s `className` are static strings, never
  conditional).
- **Fix** (`src/App.tsx`, `src/index.css`): selection state no longer touches `className` at all. The row's
  `className` is now the static string `"service-row reveal"`, unconditionally, on every render — React performs
  no DOM write for it regardless of selection, so the engine's imperatively-added "is-visible" class can never be
  clobbered. Selection is now carried by a separate `data-selected` attribute (`data-selected={selected?.id ===
  service.id ? "" : undefined}`), which React diffs and writes independently of `className`. CSS selectors updated
  from `.service-row.is-selected` to `.service-row[data-selected]` (background sweep, color inversion, arrow
  offset — same visual behavior, different, non-clobberable selector).

### Preserved

- The capabilities array, selection/open state, and the detail overlay itself are untouched — this was never a
  data-removal or state-management bug (the capabilities list was never filtered, mutated or reordered; confirmed
  during investigation, consistent with the user's own description that this was a rendering/visibility bug, not a
  data bug). No visual design change: the dark-inversion sweep, padding shift and arrow offset on selection look
  identical, just driven by an attribute selector instead of a class selector.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed.
- `node --experimental-strip-types --test tests/*.test.mjs`: 37 of 37 passed (one existing assertion updated to
  match the new `data-selected` pattern; one new regression test added — see Notes).
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Live reproduction before and after the fix, Playwright-driven Chromium against the dev server**, reading
  `getComputedStyle(row).opacity` directly at each step rather than relying on screenshots alone:
  - **Before the fix**: confirmed the exact bug — clicked row's opacity read `0` immediately after clicking, and
    stayed `0` through scrolling with the overlay open, closing the overlay, and scrolling the page up and down
    afterward. `display`/`visibility` remained `grid`/`visible` throughout (confirming it was an opacity problem,
    not a DOM-removal or display problem), and the row was still clickable and still opened the overlay.
  - **After the fix**: ran the identical sequence — the clicked row's opacity stayed `1` throughout clicking,
    scrolling with the overlay open, closing, and scrolling up/down afterward.
  - **Full checklist pass**: clicked each of the 5 capabilities in turn (open, then close via Escape) and confirmed
    all 5 rows stayed at `count=5`, all non-yet-revealed rows aside, opacity `1` after every cycle; switched
    directly between two capabilities without closing in between and confirmed the overlay content updated to the
    newly-clicked one; confirmed the hover sweep (`::before` transform) still activates; confirmed a real
    `Tab`-sequence reaches a `.service-row` and `Enter` opens its detail; confirmed 390px mobile and
    `prefers-reduced-motion: reduce` both show all 5 rows at opacity `1` after a click-then-close cycle; zero
    console errors and no horizontal overflow throughout.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a live-site check.

### Notes

- Added a new, permanent regression test (`tests/stack-bricks.test.mjs`, "service-row's className is never
  recomputed by selection…") that asserts directly against the source pattern that caused the bug: no template
  literal with a conditional segment in `service-row`'s `className`, a static `className="service-row reveal"`
  string, and no leftover `.service-row.is-selected` class selector in the stylesheet. This encodes the root cause
  as a standing check, not just a one-time fix, since the underlying hazard (imperative DOM mutation outside
  React's tracking, vulnerable to any future conditional `className`) could otherwise recur on a different element.

## 2026-10-02 — About: replace the static description/education layout with a Decision Lens principle selector

### Context

The user supplied a detailed specification replacing the static About/Education section with a directly-interactive
"Decision Lens" selector answering "how does Abinash think when making engineering decisions?" — four fixed
engineering principles (Features/Systems/Trade-offs/Reliability, Systems active by default), a large statement +
explanation + 4-item evidence row for whichever is selected, and an accessible manual-activation tablist on the
left. The spec was explicit and repeated that this must feel like a *different* interaction language from
Experience's same-day scroll-driven timeline — selection only through direct interaction (click/keyboard/touch),
never scroll-advanced — and must reuse the existing visual system, motion easing, and accessibility conventions
rather than introduce new ones. Main-page layout/interaction change, treated as a protected-system change per
`AGENTS.md`/`CHANGE_PROTOCOL.md`.

### Changed

- **`src/App.tsx`** — removed the static `.about-layout`/`.focus-line` markup and replaced it with:
  - `PrincipleSelector`: a full WAI-ARIA manual-activation tablist with roving tabindex — `role="tablist"` wrapping
    four `role="tab"` buttons, `aria-selected`/`aria-controls` wired to a single `role="tabpanel"`, only the
    selected tab in the normal `Tab` order. `ArrowUp`/`ArrowDown` move keyboard focus between tabs (wrapping at the
    ends) via a local `focusIndex` ref array *without* changing the selection; `Enter`/`Space` commits the focused
    tab. Click selects immediately.
  - `PrincipleContent`: renders the active principle's statement/explanation/4-item evidence row, reusing the exact
    same enter-transition technique `ExperiencePanel` already established the same day (an `is-entered` class
    toggled via one `requestAnimationFrame` tick, skipped on first mount) — not a new pattern.
  - `About` itself now holds `activeIndex` state (default `1`, i.e. "Systems") and composes the two above inside
    the existing `principle-layout reveal scroll-layer` wrapper — the *same* `.reveal`/scroll-layer entrance the
    old `.about-layout` used, just renamed; no new entrance mechanism. `education` still renders, below the
    evidence row, as a quiet continuation.
  - `SectionHeader` is still used unmodified for the eyebrow/index/reveal machinery every section shares; only a
    scoped `.about .section-header h2` CSS override shrinks this section's own title instance to a "question" size,
    since the large engineering statement — not the section title — is now the section's dominant visual.
- **`src/index.css`** — removed `.about-layout`/`.focus-line` and their mobile overrides; added `.principle-layout`
  (30/70 desktop column split, same proportions as Experience's), `.principle-selector`/`.principle-tab` (thin
  rules between items, active tab larger/darker/indented, matching "mechanical calibration instrument, not a tab
  bar" — no cards, shadows, gradients, or pills anywhere in this block), `.principle-content`/`.principle-statement`
  (`clamp(40px,5.5vw,72px)`, `max-width:65%` of its own now-unconstrained container so it wraps to roughly the
  3–4 lines the spec asked for, not 6), `.principle-evidence` (4-column grid with vertical rules, no card/box
  styling), and `.about-education` (a single thin top rule, well below the evidence row). Renamed the two
  `.about-layout` references in the shared reveal rules to `.principle-layout` so the identical entrance mechanism
  keeps working under its new name. Added a `≤800px` override (selector becomes a horizontal wrapping tap row,
  evidence collapses to one column) — same component and state as desktop, CSS-only mode switch, matching the
  spec's explicit "do not simply shrink the desktop layout."
- **`src/app/domain/portfolioData.ts`, `src/app/application/portfolioContract.ts`** — added `EngineeringPrinciple`/
  `EngineeringPrincipleEvidence` types and a new required `engineeringPrinciples: readonly [EngineeringPrinciple,
  EngineeringPrinciple, EngineeringPrinciple, EngineeringPrinciple]` on the document (same fixed-4-tuple pattern as
  `storySteps`/`decisionLabels`), plus two new `labels` strings (`principleSelectorAria`, `educationLabel`) — all
  data-driven chrome, no principle content or copy hardcoded in `App.tsx`.
- **`portfolio.json`, `fixtures/portfolio.fixture.json`** — populated `engineeringPrinciples` (four principles,
  each with a statement/explanation/4-item evidence tuple grounded in the portfolio's own real experience/case-study
  facts — e.g. Reliability's evidence cites the same pytest/Vitest/CI facts already documented in Experience and
  Projects, not invented metrics), updated `sections.about.eyebrow`/`title` to "About / Engineering" / "What lens do
  you bring to engineering decisions?", and added the two new label values. The fixture's principles use its own
  separate synthetic wording (consistent with its established "Alex Morgan" identity), not a copy of the real text.
  `about.description`/`location`/`exploration`/`interestsLabel`/`interests` were left completely unchanged in both
  files — still present, still validated, simply no longer rendered by any component (see Notes).

### Preserved

- `SectionHeader`'s shared component and CSS, and every other section's title size, are untouched — only a scoped
  selector changes About's own heading instance. The existing `.reveal`/scroll-layer entrance mechanism is reused
  under a new class name, not replaced. No `IntersectionObserver`, scroll track, or any scroll-position-driven state
  was added anywhere in this section — confirmed by design (no such code exists in `About`/`PrincipleSelector`/
  `PrincipleContent`) and by browser verification (selection unchanged after scrolling, see below). Projects,
  Experience, Stack, Services, Contact, Navigation, the cursor system, and global typography/color tokens were not
  touched — `git diff --stat` after this round shows changes scoped to About's own code paths plus the two renamed
  shared reveal selectors.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 37 of 37 passed (no test needed updating this round;
  the existing motion-policy/reveal tests already generically cover the renamed `.principle-layout` reveal rule).
- `node -e "JSON.parse(...)"` and `validatePortfolioDocument`: passed against both the edited `portfolio.json` and
  `fixtures/portfolio.fixture.json`.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Browser verification, Playwright-driven Chromium against the dev server.** Because the fixture now carries its
  own complete, synthetic `engineeringPrinciples`, interaction mechanics were verified directly against it (no
  temporary swap needed for that part); a separate temporary swap of the *real* `engineeringPrinciples`/`sections.
  about`/`education`/two labels (backed up first, restored after — confirmed via `git diff` showing only the
  intended fields changed) verified the real copy specifically. **Simulated input only, not physical devices, not
  the live site:**
  - Initial state: "Systems" active by default, correct statement/explanation/4 evidence items.
  - No scroll-jacking: scrolled the page 400px down and back up while on the section and confirmed the selected
    principle never changed — this was checked explicitly, not just assumed, since it's the key distinction from
    Experience.
  - Clicked each of the 4 tabs in turn: `aria-selected` moved correctly each time, and the statement/evidence-count
    (always 4) updated together with it.
  - Keyboard: a real `Tab`-sequence landed on a `role="tab"` element; `ArrowDown` moved focus to a different tab
    (confirmed by comparing `document.activeElement` text before/after, including correct wrap-around from the
    last tab to the first) while the *selected* principle stayed unchanged (confirmed directly); `Enter` then
    committed the focused tab's selection; the focused tab showed a non-`none` `:focus-visible` outline.
  - 390px mobile: no horizontal overflow; tapping a tab switched the panel's content; screenshot-reviewed the
    horizontal wrapping selector row with the active tab visually distinguished.
  - Reduced motion: `.principle-layout` opacity stayed `1`, and `.principle-content` opacity stayed `1` immediately
    after switching principles (never caught mid-transition).
  - Screenshot-reviewed both the default "Systems" state and "Reliability" against the real portfolio content,
    including the education continuation block beneath the evidence row — confirmed visually that the large
    statement reads as the dominant element (3–4 natural line wraps after the width fix described below, not a
    forced line count) and that the evidence row's thin-rule, no-card treatment matches the rest of the site.
  - Zero console errors across every pass.
- **A sizing bug caught by screenshot review during this change's own verification, fixed before being considered
  done:** `.principle-content` initially had its own `max-width:760px`, and `.principle-statement` was `max-width:
  65%` *of that* (≈494px) rather than of the actual grid column (~990px at 1440px viewport) — producing 6 cramped
  line wraps instead of the spec's targeted 3–4. Root-caused to the redundant nested `max-width`, fixed by removing
  `.principle-content`'s own cap so the statement's `65%` resolves against the real column width, re-verified via
  `getBoundingClientRect()` and a fresh screenshot.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- `about.description`, `location`, `exploration`, `interestsLabel`, and `interests` remain in the schema, the
  contract, and both data files, completely unmodified — they are simply no longer consumed by any component. This
  is the same "stop rendering, don't delete" treatment already used elsewhere in this codebase for superseded
  fields; nothing was removed from `portfolio.json` itself, so restoring their visibility later would be a
  component-only change, not a data-recovery one.
- `STABILITY_CONTRACT.md` gained a new About clause (the previous contract had none, since the old section had no
  real interaction to protect); `STABLE_BASELINE.md` was deliberately left untouched, as it is an explicitly frozen
  historical snapshot of a specific past commit, not a living description of current behavior.

## 2026-10-02 — Engineering Stack: scroll-driven tile assembly and hover/focus category emphasis

### Context

The user asked to make the brick-wall Engineering Stack "feel alive": as the section scrolls into view, individual
tiles should assemble from scattered/displaced positions into the existing final grid (deterministic per tile, not
random, not hardcoded per technology), reversible with scroll direction; separately, hovering or focusing a tile
should emphasize its whole category (e.g. all Frontend tiles) while muting the rest, in a three-tier scheme
(hovered tile / same-category / other categories). Explicit constraints: preserve the exact existing puzzle layout,
no cards/scale/dramatic effects, reduced motion must skip the assembly but keep category highlighting working, and
the whole thing must stay data-driven with no `if technology === "Angular"`-style branching. Main-page
motion/interaction change, treated as a protected-system change per `AGENTS.md`/`CHANGE_PROTOCOL.md`.

### Changed

- **`src/stackLayout.ts`** — added `stackTileMotion(tile)`, a pure function of `tile.index`/`tile.column` only
  (never `tile.name`/`tile.category`) that indexes into a fixed 8-entry palette of x/y displacement directions and
  derives a per-tile opacity floor, returning 3-point `{x, y, opacity}` keyframe strings in the same
  `"entry,middle,exit"` format every other `data-scroll-layer` on the site already uses. `layoutStackTiles` itself
  and its brick-wall packing algorithm are completely unchanged — this only adds assembly metadata on top of the
  positions it already computes.
- **`src/App.tsx`** — `Stack` now holds `active: {index, category} | null` hover/focus state. Each `<li>` gained
  `data-scroll-scene` (making every tile its own scroll scene) and `data-emphasis="self"|"category"|"muted"`
  (computed from `active` against the tile's own `data-category`). The tile's visible content (index/name/footer)
  now sits inside a new inner `<span class="stack-tile-motion scroll-layer" data-scroll-layer>` carrying the
  computed `data-x`/`data-y`/`data-opacity` from `stackTileMotion`, deliberately a different element than the outer
  `<button>` that the hover/focus emphasis styling targets. `onMouseEnter`/`onFocus`/`onMouseLeave`/`onBlur` on the
  button set/clear `active`.
- **`src/index.css`** — moved the tile's grid/padding from `.stack-tile button` onto the new `.stack-tile-motion`
  element (the scroll-driven one), leaving `.stack-tile button` to own only background/color/opacity (the
  hover/focus/emphasis-driven ones) — see Notes for why this split matters. Merged `[data-emphasis="self"]` into
  the existing hover/`:focus-visible` selectors (background invert, name shift, category/reference swap) so
  keyboard focus and the new emphasis state produce the identical visual treatment hover already had. Added
  `.stack-tile[data-emphasis="muted"] button{opacity:.4}`. Updated the `≤800px` override block to match the new
  element split (`min-height` stays on `button`, padding moves to `.stack-tile-motion`).
- **`tests/stack-bricks.test.mjs`** — added `stackTileMotion` to the imports; added `"Stack"` to the two existing
  AST-based exemption lists (the opacity-literal-keyframe check and the travel/no-scale-or-rotate check) that
  already exempt `ProjectDetail`/`ArchitectureDiagram`, since per-tile computed motion inherently needs a JS
  expression rather than a literal JSX string — the same accommodation already established for those two
  components. Added a new test asserting `stackTileMotion`'s output directly (3-point keyframes, middle frame at
  rest/full opacity, ≤60 px travel, ≥0.2 opacity floor, never carries `scale`/`rotate`) against the real stack plus
  two synthetic tile counts, so the removed per-JSX-literal coverage is replaced with an equally strict,
  function-level guarantee rather than weakened. Rewrote the `renderedTiles()` test helper to locate each `<li>`'s
  own attributes and its index/name text independently of the markup between them (it previously hardcoded the
  exact old DOM structure as one single regex and broke when the new wrapper span was introduced).

### Preserved

- The final, resting brick-wall layout — every tile's exact grid position/span at every breakpoint — is byte-for-byte
  the same `layoutStackTiles` output as before; assembly only affects the displaced *entry* state, never the
  settled position, confirmed by screenshot comparison (see below) showing no layout shift once centered.
- The existing once-only `.reveal` entrance, the `usedIn`/category hover swap's existing 350/300 ms timings, and
  the responsive 12/7/2-column grid switch are all unchanged — assembly and emphasis are additive layers on top of
  the existing tile, not a replacement for it.
- No tile opens a detail/modal on click (confirmed still true — only `onMouseEnter`/`onFocus`/`onMouseLeave`/
  `onBlur` were added, no `onClick`).

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 38 of 38 passed, including the new
  `stackTileMotion` bounds test and the rewritten `renderedTiles()`-dependent tests.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Browser verification, Playwright-driven Chromium against the dev server (fixture data), simulated input only,
  not a physical device:**
  - Scrolled the Stack section's first tile from off-screen to vertically centered: its `.stack-tile-motion`
    transform read a non-identity translate (`-42px` on the configured axis) while off-center, and settled to
    within a fraction of a pixel of identity with opacity ≈1 once centered — confirming the assembly keyframes are
    actually live and scroll-coupled, not just configured. Scrolling back to the top reproduced the displaced
    transform again, confirming reversal. (An initial run of this check used `window.scrollTo` without an explicit
    `behavior`, which inherits the site's `html{scroll-behavior:smooth}` and animates asynchronously — the first
    pass under-waited and incorrectly looked like the motion wasn't engaging at all; re-run with
    `behavior:"instant"` and adequate waits confirmed the feature works correctly. Documented here since it could
    otherwise look like a false "all good.")
  - Hovered a Frontend tile: its own `data-emphasis` read `self`; another Frontend tile read `category`; a
    Backend/Data/AI-Systems tile read `muted` with its button's computed opacity at `0.4`. Moving the pointer away
    cleared `data-emphasis` on all tiles. Keyboard-focusing a tile (no mouse) produced the identical `self`
    emphasis, confirming the two activation paths share one code path.
  - Reduced motion (`reducedMotion:"reduce"` context): `.stack-tile-motion`'s transform read `none` regardless of
    scroll position (assembly skipped, as required); hovering a tile still produced `data-emphasis="self"` and the
    muted tile's opacity still read `0.4` (category highlighting still fully functional under reduced motion, as
    required).
  - 390 px mobile viewport: button `min-height` and the motion span's padding matched the existing `≤800px`
    override values, confirming the responsive layout split wasn't disturbed by the new inner element.
  - Screenshot-reviewed the settled section (identical to the pre-existing puzzle layout, no shift) and the hover
    state (hovered tile inverted, same-category tiles at full strength, every other category visibly muted) against
    real portfolio category names (Frontend/Backend/Data/AI-Systems) via a temporary fixture data swap, confirming
    the three-tier scheme is visually correct, not just attribute-correct.
  - Zero console errors across every pass.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- The spec suggested rotation as part of the "coming together" feel. This was deliberately **not** implemented:
  the codebase's existing, enforced motion-policy tests forbid `data-scale`/`data-rotate` on any non-decorative
  structural layer, reserving them for a specific decorative-only exemption list Stack tiles are not part of.
  Rotation/scale here would have meant weakening that existing guard rather than extending the section, and the
  spec's own overall language elsewhere ("not a pinball machine," avoiding gratuitous/spring-like motion) supports
  the more restrained x/y/opacity-only treatment actually built.
- Assembly motion (`.stack-tile-motion`, scroll-driven) and category emphasis (the outer `button`, hover/focus-
  driven) are deliberately kept on two different elements. Had they shared one element, the sitewide reduced-motion
  rule `.scroll-layer{opacity:1!important}` — which must always force assembly opacity to settle — would also have
  forced away the muted-category opacity on the same element, breaking the requirement that highlighting keep
  working under reduced motion. Splitting them avoids that collision without any reduced-motion-specific exception
  in the component itself.
- Temporarily added `playwright` as a devDependency for this round's browser verification; reverted
  (`git checkout -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile`) before committing, same as
  every prior round this session that used it.

## 2026-10-02 — About: Education progression (replaces the former quiet qualification list)

### Context

The user asked to replace the About section's quiet education list with an interactive, scroll-driven progression
showing the two degrees as two layers of the same technical foundation: Foundation (B.Tech) initially emphasized,
Depth (M.Sc.) becoming emphasized as the user scrolls deeper, reversible with scroll direction, with large
architectural year typography, a subtle progression indicator near the center divider, and the existing two-column
composition preserved exactly (never a carousel, tabs, accordion, or vertical timeline). Explicit constraints: this
had to feel like a third, visually distinct interaction language from both Experience's scroll-stepping and the
Decision Lens selector's click/keyboard activation directly above it in the same section; concise, not another
resume; fully data-driven with no degree-specific content hardcoded in the component; reduced motion must keep the
content readable and keyboard-accessible with no animated transitions. Protected-system change under
`AGENTS.md`/`CHANGE_PROTOCOL.md` — the system affected, the reason, the regression risk and the test plan were
stated to the user before any edit, per `AGENTS.md`'s "Before Modifying A Protected System."

### Changed

- **`src/app/domain/portfolioData.ts`, `src/app/application/portfolioContract.ts`** — replaced the old
  `education: readonly { qualification: string }[]` free-form list with a fixed 2-tuple,
  `education: readonly [EducationChapter, EducationChapter]` (tuple position is the role: index 0 = Foundation,
  index 1 = Depth — the same fixed-tuple discipline already used for `engineeringPrinciples`). Each
  `EducationChapter` carries `institution`/`degreeShort`/`field`/`yearStart`/`yearEnd` plus two generic
  `metaPrimary`/`metaSecondary` `{label, value}` rows, so the component renders whichever two facts a chapter's own
  data supplies without any chapter-specific branching. Added a `tuple2()` contract helper (mirroring the existing
  `tuple4()`) and a uniqueness check on `education[].id`, matching the pattern already used for `experience`/
  `services`.
- **`src/educationMotion.ts`** (new file) — `educationChapterMotion(index: 0 | 1)`, a pure function of only the
  chapter's fixed tuple position (never its institution/degree/field) returning mirrored 3-point `data-opacity`/
  `data-y` keyframe strings: the two chapters' curves are exact complements of each other (Foundation 1→0.6→0.2,
  Depth 0.2→0.6→1), meeting at a shared `0.6` "transition zone" at the scroll midpoint, bounded to a `0.2` floor and
  ≤10 px travel. Also exports `educationIndicatorHeight`/`educationMarkerTravel`, the single source of truth shared
  between the progression indicator's CSS track height and its scroll-driven travel distance so the two can never
  drift out of sync.
- **`src/App.tsx`** — added `EducationProgression`, which renders the fixed 2-tuple as `.education-track` (a
  `position:sticky` pin shell reusing the same generic tall-track-plus-sticky-inner-panel pattern Hero/Contact/
  Experience already established, sized as a fixed `190svh` since this is always exactly two chapters, not a
  per-entry-count track like Experience's) containing two `.education-chapter` `data-scroll-layer` elements (each
  reading `educationChapterMotion()`) and a `.education-indicator-dot` layer (reading `educationMarkerTravel`) that
  translates along a fixed track from the Foundation end to the Depth end. No `IntersectionObserver`, no React state
  tracking "which chapter is active," no click handler changing emphasis — the crossfade is purely the shared
  engine's existing phase/smoothstep/damping sampling of live scroll position, which is also what makes it
  reversible for free: scrolling up simply samples the same curve at an earlier progress value. `About` now renders
  `<EducationProgression chapters={portfolio.education} />` inside the same `about-education` wrapper (same thin top
  rule, same small label) the old quiet list used.
- **`src/index.css`** — added `.education-track`/`.education-sticky`/`.education-grid` (the pin shell and the
  `1fr auto 1fr` two-column-plus-divider grid), `.education-chapter-index`/`.education-year`/`.education-year-rule`/
  `.education-institution`/`.education-subline`/`.education-meta*` (the architectural year typography and
  supporting-fact rows, reusing the site's existing `var(--ink)`/`var(--muted)`/`var(--line)` tokens and thin-rule
  idiom — no new colors, cards, gradients or shadows), and `.education-indicator`/`.education-indicator-track`/
  `.education-indicator-dot` (the progression line and its moving marker, sized from the same
  `--indicator-height` custom property the component sets from `educationIndicatorHeight`). Added a ≤800 px override
  (grid becomes a single stacked column with a thin rule between chapters, the indicator is hidden) and a reduced-
  motion override (`.education-track{height:auto!important}.education-sticky{position:relative;min-height:auto}`,
  matching Hero/Contact/Experience's own reduced-motion un-pinning) — both chapters then settle at the sitewide
  `.scroll-layer{opacity:1!important}` rule shared by every scene layer, with no Education-specific code needed for
  that fallback.
- **`tests/stack-bricks.test.mjs`** — imported `educationMotion` and added `"EducationProgression"` to the same two
  AST-based exemption lists already covering `Stack` (the generic opacity-literal and travel/no-scale-or-rotate
  checks), since Education's crossfade intentionally rests at `0.6`, not `1`, at the scene's middle keyframe — a
  genuine design difference from the "reveal-then-rest-at-full-opacity" semantics those generic checks protect, not
  an oversight. Added a dedicated test asserting the real invariants directly against `educationChapterMotion()`'s
  output: 3-point keyframes, readable `0.2` floor, each curve reaching near-full opacity somewhere in its range
  (never permanently dim), the two chapters' curves being exact mirrors of each other, Foundation starting fully
  emphasized and Depth ending fully emphasized, ≤20 px travel, no scale/rotate, and the marker's travel keyframe
  matching `educationIndicatorHeight` exactly. `tests/content-architecture.test.mjs` and
  `tests/github-activation.test.mjs` also compile `App.tsx` in their own sandboxed module contexts and needed the
  same `"./educationMotion"` case added to their `require` stubs (the same thing `"./stackLayout"` already needed
  there) — without it those two files failed outright at module-load time before any of their own tests could run.
- **`portfolio.json`, `fixtures/portfolio.fixture.json`** — replaced the old `qualification` strings with the new
  2-tuple shape. Real data: Foundation = Bharati Vidyapeeth (DU) College of Engineering, Pune (B.Tech, Information
  Technology, 2020→2024, metaPrimary "Degree"/"Bachelor of Technology", metaSecondary "Period"/"2020 → 2024");
  Depth = HFT Stuttgart (M.Sc., Software Technology, 2025→2027, metaPrimary "Focus"/"Architecture · Systems ·
  Verification", metaSecondary "Status"/"Present") — the same facts the prior qualification strings already stated,
  now structured. The fixture's two chapters use its own separate synthetic institutions/fields (consistent with
  its established "Alex Morgan" identity), not a copy of the real content.

### Preserved

- The two-column composition, the Decision Lens principle selector directly above (fully independent state —
  confirmed by browser verification that scrolling Education never changes the selected principle and selecting a
  principle never changes Education's scroll-driven state), the `about-education` wrapper's existing thin top rule
  and small eyebrow label, and every other section's layout/motion were untouched — `git diff --stat` for this round
  is scoped to the files listed above.
- No scroll-jacking: native scroll remains fully in control throughout; the crossfade only ever samples current
  scroll position, never captures or redirects wheel/touch input.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 39 of 39 passed across all three test files, including
  the new `educationChapterMotion` bounds test.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded; the regenerated, gitignored
  `src/app/generated/githubPortfolio.json` snapshot now carries the new education shape, confirmed by inspection.
- **Browser verification, Playwright-driven Chromium against the dev server (fixture data), simulated input only,
  not a physical device:**
  - Sampled chapter opacity near scroll-entry (`[0.999, 0.201]` — Foundation high, Depth at its floor), at the
    scroll midpoint (`[0.621, 0.579]` — both roughly equal, the transition zone), near scroll-exit (`[0.223,
    0.977]` — Depth high, Foundation at its floor), and after scrolling back to the entry position (`[0.959,
    0.241]` — reproducing the entry state, confirming reversibility) by reading `getComputedStyle(...).opacity`
    directly at each step.
  - Confirmed the progression indicator dot's translateY grows from ≈0px near scroll-entry to ≈153px (of a 160px
    track) near scroll-exit, tracking the same progress driving the chapter crossfade.
  - Confirmed the Decision Lens selector's active tab ("Systems") was unchanged after scrolling fully through
    Education, and the grid's column widths stayed constant across the whole scroll range (no layout jump).
  - Reduced motion: both chapters' opacity read `1` regardless of scroll position, and `.education-sticky` computed
    to `position:relative` (unpinned), confirming the static, equally-emphasized fallback.
  - 390 px mobile: `.education-grid` computed to `display:block` (stacked), `.education-indicator` to
    `display:none`, and `document.documentElement.scrollWidth` did not exceed the viewport (no horizontal
    overflow).
  - Confirmed every rendered institution/degree/meta value came from the fixture's data (`Fixture State
    University`, `Fixture Institute of Technology`, `Bachelor of Science`, `Distributed Systems`, `2016`, `2021`
    all present in the rendered HTML), not hardcoded component text.
  - Screenshot-reviewed the Foundation-emphasized, transition-zone, and Depth-emphasized states against the
    fixture's content at 1440px: Foundation column legibly bold/dark with Depth visibly muted near scroll-entry,
    both columns at comparable weight at the midpoint, and the emphasis fully reversed (Depth bold, Foundation
    muted) near scroll-exit, with the indicator dot visibly at the corresponding position each time.
  - Zero console errors across every pass.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- Education's crossfade deliberately does not rest at full opacity (`1`) at the scene's middle keyframe, unlike
  every other structural layer's opacity curve on this site. That generic invariant protects against content being
  stranded dim after a one-time reveal; Education's two chapters are a genuine, continuous A/B emphasis crossfade
  where one is legitimately more prominent than the other at every point along the range, which is the entire
  premise of the feature. `EducationProgression` is exempted from that generic check the same way `Stack` already
  is, with an equally strict, dedicated replacement test — not a weakening of the policy, a recognition that this
  component's invariant is genuinely different.
- The pin shell's fixed `190svh` height (rather than a data-length-scaled height like Experience's
  `entries.length * 100svh`) reflects that Education is structurally always exactly two chapters, per the
  `readonly [EducationChapter, EducationChapter]` tuple — there is no "N chapters" case to scale for.
- Temporarily added `playwright` as a devDependency for this round's browser verification; reverted
  (`git checkout -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile`) before committing, same as
  every prior round this session that used it.

## 2026-10-04 — Scroll: dampen extreme wheel/trackpad momentum, not everyday scrolling

### Context

The user asked to fix a narrow, specific problem: a very aggressive mouse-wheel or trackpad gesture can produce a
native wheel event with a `deltaY` of 1000px+, letting the browser jump through several sections almost
instantaneously. The explicit request was to preserve slow/normal/fast scrolling completely unchanged, never force
section-by-section scrolling or scroll snapping, never hijack scrolling with a custom engine, never add artificial
delays, and never interfere with keyboard navigation, Page Up/Down, scrollbar dragging, or touch — only
progressively dampen the portion of input that is genuinely extreme, while still letting a sustained aggressive
gesture reach the bottom of the page quickly. Explicitly scoped protected-system change under
`AGENTS.md`/`CHANGE_PROTOCOL.md`'s "Explicit Override" clause (`CHANGE_PROTOCOL.md` line ~121): the codebase's own
`MOTION_SYSTEM.md` rule ("preserve native browser wheel... scrolling. No scroll hijacking.") was read first, the
conflict and regression risks were stated to the user before any edit, and the override is scoped to exactly the
narrow case requested — nothing else about native scrolling changed.

### Changed

- **`src/useParallaxEngine.ts`** — added one `wheel` listener (`onWheel`), registered/cleaned up in
  `useScrollSceneEngine` alongside every other input listener the engine already owns (pointer, resize, orientation,
  scroll) — no second scheduler, no competing scroll engine. For any event at or under a 160px pass-through
  threshold, the listener returns immediately and does nothing at all (not even `preventDefault()`) — slow, normal,
  and deliberately fast scrolling are byte-for-byte native, untouched. Above that threshold, `event.preventDefault()`
  is called and `window.scrollBy({top: dampenWheelDelta(raw), behavior: "instant"})` applies a compressed delta
  instead. `dampenWheelDelta()` (exported, pure) compresses only the *excess* above the threshold through an
  asymptotic curve — `160 + 420·(1 − e^(−excess/420))` — so damping grows progressively stronger for more extreme
  input without ever hard-capping a single event's contribution (it approaches, but never fully reaches, ~580px).
  Pinch-zoom (`event.ctrlKey`) and events inside the overlay's own `.overlay-scroll` container are explicitly
  bypassed, since that scroll area is independent and self-contained. `normalizedWheelDelta()` handles the rarer
  `deltaMode` line/page units so the threshold comparison is always in consistent pixel terms.
- **`tests/stack-bricks.test.mjs`** — the existing regression test's blanket `assert.ok(!/lenis|locomotive
  |scroll-snap|wheel/i.test(...))` ("native scrolling must stay untouched") was narrowed to drop only `wheel` from
  the prohibited-word list (keeping the `lenis`/`locomotive`/`scroll-snap` prohibition fully enforced — no
  scroll-jacking library or CSS scroll-snap was introduced), and a new dedicated test was added asserting the actual
  invariants that replace it: pass-through below 160px (for both positive and negative deltas), genuine damping
  above it (output always less than input), monotonically increasing output as input grows (no erratic jumps),
  output never exceeding the asymptotic ceiling, sign preservation, meaningful (non-collapsing) contribution even at
  very extreme input, and structural source checks confirming the listener is registered non-passive, bypasses
  pinch-zoom and the overlay's own scroll container, and uses `behavior: "instant"` (never `"auto"`) for its
  programmatic scroll. `wheelPassThrough`/`wheelSoftRange` were also exported so the test references the same
  constants rather than duplicating magic numbers.

### Preserved

- Keyboard (arrows, Page Up/Down, Home, End), scrollbar dragging, and touch scrolling are categorically unaffected —
  none of them dispatch `wheel` events, so this code never runs for them. Confirmed via isolated-page Playwright
  checks for each input method (see Regression Testing below), not just by code inspection.
- The overlay's independent nested scrolling (`.overlay-scroll`) and pinch-zoom are explicitly bypassed.
- Every scroll-linked system (document progress, parallax, reveals, Experience's active index, Education's
  crossfade) continues to read the same `window.scrollY` the engine's existing `scroll` listener already reacted to
  — this change only affects how far a single wheel event moves that value, never how scroll position maps to
  animation state, so nothing about scroll-linked synchronization changes.
- `prefers-reduced-motion` behavior is unchanged: damping is not a CSS animation or transition, so it is
  deliberately left active under reduced motion (see Notes), and the engine's existing reduced-motion neutralization
  of `.scroll-layer` transforms was not touched.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 40 of 40 passed, including the new wheel-damping test
  and the narrowed native-scrolling test.
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded.
- **Browser verification, Playwright-driven Chromium against the dev server, real wheel events via
  `page.mouse.wheel()` (which dispatches genuine wheel input through Chromium's input pipeline, not synthetic
  DOM-only events), simulated input only, not a physical device:**
  - Pass-through: single wheel events of 20/60/100/150px each produced exactly that much `scrollY` change — no
    measurable difference from native behavior.
  - Damping: single wheel events of 300/600/1200/2500px produced `scrollY` changes of 279/433/545/578px
    respectively — each clearly less than the raw input, each still substantial, and consistent with
    `dampenWheelDelta()`'s formula to within rounding, confirming the browser-level behavior matches the unit-tested
    function exactly.
  - Reach-the-bottom: a sustained sequence of extreme (1800–2000px) wheel events reached the exact bottom of the
    page (`scrollY === scrollHeight - innerHeight`) in roughly 24 events — not a meaningfully slower path to the
    bottom than before.
  - Scroll-linked sync: after a large damped flick landing mid-Experience-section, `--progress` matched
    `scrollY / pageMax` to four decimal places, and Experience's active year/company/period (selector and panel)
    were mutually consistent once their own pre-existing CSS transition settled — confirming no desync was
    introduced (an initial screenshot taken before that transition settled looked inconsistent; re-checked after
    waiting for the transition, which is pre-existing, unrelated behavior).
  - Keyboard/Page Up/Down/Home/End, each tested in an isolated page/context to avoid cross-test interference:
    `ArrowDown` → 40px, `PageDown` → 787px (≈ viewport), `End` → exact `pageMax`, `Home` from 5000px eventually
    settled to exactly `0` (the brief delay is the page's own pre-existing `scroll-behavior: smooth`, unrelated to
    this change and unaffected by it), `PageUp` at the top stayed at `0` — all fully native, zero interaction with
    the new listener.
  - Pinch-zoom (`ctrlKey`) path and the overlay's `.overlay-scroll` bypass were confirmed directly from the
    listener's own early-return checks (exercised by the structural source assertions in the new test) rather than
    simulating an actual OS-level pinch gesture, which Playwright cannot reproduce faithfully.
  - Touch: a mobile-emulated context (390×844, `hasTouch`) loaded with zero console errors and zero horizontal
    overflow; touch scrolling is unaffected by construction (the listener only binds `wheel`), confirmed by code
    inspection since Playwright's synthetic `TouchEvent` dispatch does not drive Chromium's native touch-scroll
    compositor path in a way that would meaningfully exercise it further.
  - Reduced motion: an extreme wheel(1200) event still produced `scrollY = 545`, matching the normal-motion result
    exactly (damping deliberately stays active), while a `.scroll-layer` element's computed `transform` remained
    `none`, confirming the engine's existing reduced-motion neutralization is untouched.
  - No horizontal overflow at any point; zero console errors across every pass.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- **A bug was found and fixed during this round's own verification, before being considered done:** the first
  implementation used `scrollBy({behavior: "auto"})` for the damped scroll, reasoning that `"auto"` meant "apply
  immediately." It does not — per the CSSOM View spec, `"auto"` means "defer to the scrolling box's own
  `scroll-behavior` CSS property," which on this page is `smooth`. The damped `scrollBy` was therefore being
  animated over roughly 400–500ms, which both violated the task's explicit "do not use `scroll-behavior: smooth` as
  the solution" constraint and produced inconsistent, timing-dependent `scrollY` readings during verification
  (non-monotonic damping results that didn't match the formula) until root-caused. Fixed by using
  `behavior: "instant"`, which forces an immediate jump regardless of the CSS property. Documented here because the
  bug was real, present in the first commit of this round's work, and caught only by careful Playwright
  verification rather than code review alone — exactly the kind of thing `AGENTS.md`'s "distinguish simulated input
  from physical trackpad/mouse testing" and "a successful build... alone does not verify scrolling" guidance exists
  to catch.
- Reduced motion deliberately does **not** disable wheel damping. `prefers-reduced-motion` governs animated
  transitions and scroll-linked visual effects; this feature adds no animation of any kind — it only changes how
  many pixels a single extreme input event moves the page, instantly, which arguably supports the spirit of reduced
  motion (fewer jarring jumps) rather than conflicting with it.
- Temporarily added `playwright` as a devDependency for this round's browser verification; reverted
  (`git checkout -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile`) before committing, same as
  every prior round this session that used it.

## 2026-10-04 — Hero: replace the node-visual composition with a portrait layout

### Context

The user supplied a pixel-annotated design handoff reference and the real portrait photograph to implement exactly:
a two-zone Hero (headline/copy on the left, a portrait module with two geometric backing plates and a right-side
metadata stack on the right), replacing the former single-column headline plus node-illustration composition.
Explicit constraints: do not reinterpret the design, do not change the headline wording, preserve the existing
scroll/parallax system and reduced-motion behavior, do not redesign navigation or touch any other section, keep all
content data-driven, and the result must "immediately read as the same design" as the reference at the same
viewport. Protected-system change under `AGENTS.md`/`CHANGE_PROTOCOL.md` — the system affected, why, regression
risk and test plan were stated to the user before any edit.

### Changed

- **`src/app/domain/portfolioData.ts`, `src/app/application/portfolioContract.ts`** — added `person.portrait:
  string` (required) and a new `imageUrl` contract validator (mirrors the existing `resumeUrl` pattern: a local
  `/path/to/file.{jpg,jpeg,png,webp,avif,svg}` under `public/`, or an absolute HTTPS URL).
- **`src/App.tsx`** — rewrote `Hero`: `.hero-copy` (eyebrow + headline + summary, the section's only normal-flow
  child) replaces the old full-width headline; `.hero-portrait-zone` (portrait image + two backing plates, each its
  own `data-scroll-layer`) and a restructured `.hero-meta` (now a location/connector-dot/name/rule/role vertical
  stack, rather than the old full-width role/location split row) are absolutely positioned, reusing the exact
  layering pattern the removed `.hero-art` already established. `person.role` is now read twice by design (eyebrow
  and metadata) — matching the reference, not a duplication bug. Stopped rendering `portfolio.hero.visual` in Hero;
  the field remains in the schema/data files, unused, same "stop rendering, don't delete" treatment already used
  for `about.description` elsewhere in this codebase. `TechnicalVisual` itself is completely untouched and still
  renders for `ProjectDetail` and each project row's own art layer.
- **`src/index.css`** — replaced `.hero-art`/the old `.hero-meta` with `.hero-copy`/`.hero-eyebrow`/
  `.hero-portrait-zone`/`.hero-portrait`/`.hero-portrait-plate*`/`.hero-portrait-image`/the new `.hero-meta*` rules.
  `.hero-title` shrank from `clamp(57px,8.15vw,148px)` to `clamp(40px,5.3vw,82px)` (landing at ~75px at the
  reference's 1440px calibration point) with letter-spacing loosened from `-.075em` to `-.02em`, matching the
  reference's smaller, narrower-column headline role; `.hero-summary` widened from `max-width:430px` to `520px`.
  Backing plates use a translucent `rgba(216,216,210,.45)` fill (derived from the existing `--line` token, not a
  new color) over a `1px solid var(--line)` border. Added a ≤800 px override that un-pins `.hero-sticky`
  (`position:relative;height:auto;overflow:visible`) and lets `.hero-portrait-zone`/`.hero-meta` fall into normal
  document flow after the copy, since the new stacked mobile composition does not reliably fit the old fixed-height
  clipped box.
- **`src/app/domain/portfolioData.ts`'s `person.statement`** (`portfolio.json` only) — added explicit `\n` line
  breaks ("Owning and shipping\nscalable, reliable web\nproducts end to end.") so the headline always wraps at the
  reference's exact points regardless of minor width variation, rather than relying on fragile natural reflow. The
  words themselves are unchanged — this reuses the `.split("\n")` rendering the fixture's own statement already
  relied on, not a new mechanism.
- **`portfolio.json`** — added `person.portrait: "/images/portrait.jpg"`.
- **`fixtures/portfolio.fixture.json`** — added `person.portrait: "/images/fixture-portrait.svg"`, its own distinct,
  clearly synthetic abstract placeholder (never a copy of the real photo), consistent with the fixture's separate
  "Alex Morgan" identity established elsewhere in this codebase.
- **`public/images/portrait.jpg`** (new) — the real, user-supplied portrait photograph, copied verbatim (800×800
  JPEG, ~51KB, no retouching/recoloring/distortion applied).
- **`public/images/fixture-portrait.svg`** (new) — a small hand-authored abstract monochrome placeholder (flat
  shapes + "AM" monogram) for fixture/offline verification, deliberately non-photographic.
- **`tests/content-architecture.test.mjs`** — `alternateDocument()`'s hand-constructed `person` object needed the
  new required `portrait` field (`/images/portrait.alternate.svg`, matching the test's existing "every field gets
  its own distinct marker string" convention); added `"portrait.alternate"` to the list of markers the "unchanged
  React components render a structurally different portfolio" test already asserts appear in rendered output,
  extending that existing per-field check to the new field rather than leaving it uncovered.

### Preserved

- The 135svh/100svh pin shell, `data-scene-origin="visible"`, and every other scene's configuration are byte-for-
  byte unchanged — confirmed by `git diff` showing no edits outside Hero's own markup/CSS and the schema/data files
  listed above.
- Navigation, every other section, and the shared scroll-scene engine (no new scheduler, no new event listeners)
  were not touched.
- No new motion-policy exemption was needed: every new layer's keyframes satisfy the existing generic invariants
  (opacity resting at 1, ≥0.2 floor, ≤60px travel, no scale/rotate) without requiring the function-level replacement
  pattern Stack's and Education's genuinely different motion semantics needed.
- Reduced-motion behavior required zero new code: every new layer carries the same `.scroll-layer` class the
  sitewide `{transform:none!important;opacity:1!important}` rule already neutralizes.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, no errors.
- `node --experimental-strip-types --test tests/*.test.mjs`: 40 of 40 passed (after extending `alternateDocument()`
  and its assertion list for the new required field, per above).
- `PORTFOLIO_DATA_MODE=fixture node scripts/sync-github.ts && vite build`: succeeded; confirmed both
  `public/images/portrait.jpg` and `public/images/fixture-portrait.svg` are copied into `dist/images/` verbatim.
- **Browser verification, Playwright-driven Chromium against the dev server, real portfolio.json content via a
  temporary fixture swap (backed up first, restored after — confirmed via `git diff` showing only the intended
  `portrait` field addition remained), simulated input only, not a physical device:**
  - Screenshot-compared the resting composition against the supplied reference at 1440px: eyebrow position,
    headline text/line-breaks/scale, supporting-copy position/width, portrait size/position/rounded corners/crop
    fidelity, backing-plate positions and visibility, metadata stack content/order/alignment, and scroll-cue
    position all read as the same design. Two issues were caught and fixed during this comparison (see Notes).
  - Scrolled to `scrollY:350` and confirmed the portrait image's computed opacity dropped below 1 (0.51) with the
    whole composition receding coherently, confirming parallax is live and no layout breaks mid-transition.
  - Reduced motion (1440px): resting composition is visually identical to normal motion's resting state (no
    transform/opacity animation), zero console errors.
  - Tablet (1000px): proportional scale-down, no collisions between portrait and headline, zero console errors.
  - Mobile (390px): confirmed via two screenshots (initial view and scrolled) that content stacks in the correct
    order (eyebrow → headline → summary → portrait → metadata → scroll cue → Work section), nothing clipped or
    overlapping, zero horizontal overflow, zero console errors.
  - Zero console errors across every pass; zero horizontal overflow at any viewport tested.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording, the real authenticated GitHub sync/production build, and a live-site check.

### Notes

- **Two issues were found and fixed during this round's own screenshot comparison against the reference, before
  being considered done:**
  1. The metadata stack's initial `top:-15%` offset did not fully clear the portrait's top edge — the bottom row
     (role) rendered overlapping the photograph itself, illegible against it. Fixed by switching to
     `bottom:calc(100% + 20px)`, which positions the whole block a fixed gap above the portrait regardless of the
     metadata's own content height, rather than a percentage offset that happened to be too small for five stacked
     lines.
  2. The backing plates' initial fill (`rgba(244,244,240,.65)`, essentially the page's own `--paper` color at
     partial opacity) was visually almost invisible against the page background, reading as "no backing plates" at
     a glance even though the border was technically present. Fixed by using the `--line` token's RGB at `.45`
     alpha instead, giving the plates the visible-but-restrained gray fill the reference actually shows.
- The portrait image is a real, identifiable photograph of the portfolio's own owner (Abinash Anand), supplied by
  the user for their own hero section — ordinary, expected use for a personal portfolio site, not a third-party or
  impersonation concern.
- Temporarily added `playwright` as a devDependency for this round's browser verification; reverted
  (`git checkout -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile`) before committing, same as
  every prior round this session that used it.

## 2026-10-04 — Differential scroll choreography and parallax depth refinement

### Changed

- **User request:** "refine the quality of movement" sitewide so scrolling feels gradual/layered rather than flat,
  by introducing *differential* parallax depth between layer roles (decorative/background slowest, main content
  near-scroll-speed, large typography and portraits distinct from both) instead of uniformly increasing every
  existing value. Explicitly not a redesign; no visual-language, section-structure, or interaction-mechanism change.
- **`useParallaxEngine.ts` is unchanged.** This is entirely a tuning pass over existing engine inputs
  (`data-damping`, `data-phase`, and travel within each layer's existing keyframe shape) plus two small CSS-only
  additions — no new property, scheduler, loop, or animation library.
- **Hero** (`src/App.tsx`): `hero-grid` and the portrait's backing plates slowed (`data-damping` 0.08–0.1, decorative,
  travel unchanged); `hero-title`/`hero-summary` given distinct damping (0.15 / 0.22) and `hero-title`'s travel
  widened `-40→-48px`; the portrait image's own travel widened `[-18,0,24]→[-30,0,38]` (still ≤60px) for "stronger
  independent movement"; `hero-meta`/`hero-eyebrow`/`scroll-cue` each given their own damping/phase.
- **`SectionHeader`** (used by every section), **`ProjectRow`**, and **Contact** (`src/App.tsx`): kicker/label-role
  layers slowed (damping ~0.12), headings given an intermediate damping (~0.16), body-copy-role layers given a
  snappier damping (~0.17–0.22); several structural travel values widened modestly (e.g. project-copy 12→16px,
  contact heading 24→28px), all still inside the existing ≤60px structural ceiling. Decorative layers (project
  backdrop/overlay, contact grid) slowed via damping only (travel unchanged).
- **Stack** (`src/stackLayout.ts`): the 8-direction `motionProfiles` palette widened (e.g. `±42→±56`, `±36→±48`),
  still ≤60px per axis, no scale/rotate — more perceptible per-tile assembly variety.
- **Education** (`src/educationMotion.ts`): chapter y-travel widened `±10→±18` (still ≤20px, the layer's own small
  ceiling) and given `data-damping="0.11"` for a more gradual crossfade; `educationIndicatorHeight` widened
  `160→200px` (still ≤220px) for more perceptible indicator travel; the dot given `data-damping="0.16"`.
- **Experience** (`src/index.css`): the year-rail transform transition lengthened `550ms→700ms` and the panel's own
  entrance `550ms→650ms` for a more "continuous mechanical" feel. New: the panel's own children (period/company/
  role/tech/description/highlights/expand) each carry an independent `translateY(16px)` released at staggered
  delays (0–140ms) under `.is-entered`, giving "content transitions with slight vertical/parallax separation"
  without touching the discrete `activeIndex`/`IntersectionObserver` mechanism, the year selector's own transform,
  or turning the section into a carousel.
- **About / Decision Lens** (`src/index.css`): panel entrance lengthened `500ms→550ms`. New: `.principle-statement`/
  `.principle-explanation`/`.principle-evidence` each carry an independent `translateY(16px)` released at staggered
  delays (0/60/130ms) under `.is-entered`, giving the selector/headline/copy/evidence row "slightly different
  movement rates" the request asked for. Selection remains click/keyboard-only — no scroll-linkage was added.

### Preserved

- Every enforced motion-policy invariant (`tests/stack-bricks.test.mjs`, unmodified, all 40 tests still pass):
  structural `data-x`/`data-y` ≤60px, no scale/rotate on structural layers, 3-point opacity keyframes resting at 1
  with a ≥0.2 floor; Education's ≤20px y ceiling, mirrored curves, ≥220px indicator cap. No value in this change
  exceeds a pre-existing cap — all widening used existing headroom.
- Experience's discrete `activeIndex`/`IntersectionObserver` stepping, click/keyboard year-jump behavior, and
  "Read full story" hand-off; About's click/keyboard-only (non-scroll) principle selection; Stack's hover/focus
  category emphasis on a separate element from the scroll-driven assembly motion; reduced-motion neutralization
  (including the two new reduced-motion overrides added for Experience's newly-staggered panel children, since
  that panel sits outside any `.reveal` ancestor — About's new children needed none, being descendants of
  `.principle-layout.reveal`); the wheel-dampening listener; native scrolling on every input type; the existing
  `useScrollSceneEngine` scheduler (read → calculate → write, cached geometry, one RAF loop).

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, zero errors.
- `pnpm test`: all 40 tests passed, including the motion-policy invariant tests (structural travel/opacity bounds,
  Stack tile motion bounds, Education crossfade mirroring/bounds) against the new values.
- `pnpm exec vite build` (the build-system step itself; `pnpm build`'s GitHub-sync prestep fails in this sandbox for
  the pre-existing, documented reason that `PORTFOLIO_GH_TOKEN` is unset — unrelated to this change, confirmed by
  running `vite build` directly): succeeded, no warnings.
- **Browser verification, Playwright-driven Chromium against the fixture-mode dev server, simulated input only —
  not physical trackpad/mouse:**
  - Scripted scroll through the full page in 25 steps: zero console/page errors at every step; every `.scroll-layer`
    (91 found) reported a finite, non-NaN computed opacity.
  - Sampled `--scene-y`/`--scene-opacity` directly on five Hero layers at three scroll depths: all values finite,
    converging smoothly toward their configured targets (e.g. hero-grid settles at `y:85px`, hero-title at
    `y:-48px`, hero-portrait at `y:38px`, confirming the widened/re-damped values are live and distinct from each
    other, not just structurally valid).
  - Experience: clicked every year button in turn — each click updated the correct company in the panel with no
    revert (the `IntersectionObserver` click/jump race this section is known to be sensitive to did not reappear).
  - About: clicked every principle tab in turn — each click updated `.principle-statement`'s text and re-added
    `.is-entered`, confirming the staggered children re-trigger correctly on every selection change.
  - Stack: hovering a tile set `data-emphasis="category"` on siblings and reported a finite, non-NaN per-tile
    `opacity` value on the assembly layer.
  - Reduced motion (emulated `prefers-reduced-motion: reduce`, mid-scroll): zero non-neutral `.scroll-layer`
    transforms among all 91 found; `.experience-panel-company`'s own new per-child transform computed to `none`,
    confirming the added reduced-motion override works.
  - Mobile (390×844): zero horizontal overflow; `.experience-steps` computed `display:none` (flat mode intact).
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate/performance recording. Per the user's own instruction to "watch the site at normal scrolling speed,
  not only in automated tests," this round's verification remains simulated-input/headless only — physical-device
  observation of the new depth is a disclosed gap, not claimed as done.

### Notes

- This is a pure parameter-tuning and small-CSS-addition pass over existing systems; no new files, dependencies,
  or architectural concepts were introduced. `MOTION_SYSTEM.md` was updated in place (new "Differential parallax
  depth" subsection, updated travel table, updated Experience/About timing) to describe the actual resulting
  values; `ARCHITECTURE.md`'s structural descriptions of Experience/About/Education/Stack remain accurate as
  written (mechanism unchanged) and were not altered.
- No `playwright` devDependency was added this round — verification used the copy already present at
  `/opt/node-tools/node_modules/playwright` in this environment, invoked directly from a scratch script; `git
  status` confirms `package.json`/`pnpm-lock.yaml` are untouched.

## 2026-11-05 — Scroll-feel fix: compress the differential-depth damping range

### Fixed

- **User report:** scrolling "does not feel good" / not "buttery smooth," right after the 2026-10-04 differential
  scroll choreography change. Scope of this task was explicitly limited to the scrolling feel only — no other
  behavior was touched.
- **Root cause, measured rather than assumed:** Playwright-driven profiling against the fixture dev server
  (details below) ruled out raw JS/engine cost (the render callback's own execution time averaged 0.4–0.6ms, max
  under 2ms — nowhere near expensive enough to cause jank) and ruled out the pre-existing wheel-input dampening
  (typical wheel-notch magnitudes of 200–300px are reduced only 1–7% by `dampenWheelDelta`, far below a perceptible
  threshold; it only meaningfully compresses genuinely extreme 800px+ flicks, its documented narrow purpose).
  The actual cause was the 2026-10-04 change itself: it spread `data-damping` across `0.08`–`0.22`, and the lowest
  values (`0.08`–`0.11`, applied to large-travel decorative layers like `.hero-grid` and `.contact-grid`, which
  swing 130–170px) raised their settle time to ≈600ms (by the engine's own convergence formula), versus the
  pre-existing ≈250ms baseline (default damping `0.18`) before that change. A ~2.4× longer settle time on
  already-wide-swinging layers reads as "laggy"/"swimmy," not "smooth."
- **Fix (`src/App.tsx` only — no engine, CSS, or other file changed):** compressed every `data-damping` value
  introduced on 2026-10-04 into a `0.13`–`0.2` band (roughly half the previous `0.08`–`0.22` spread): decorative
  layers (`hero-grid`, `contact-grid`, backing plates, project backdrop/overlay, scroll-cue, Education's chapter
  crossfade) raised to `0.13`–`0.145`; main-content layers (body copy, project copy, contact actions/social links)
  lowered slightly to `0.17`–`0.2`; large typography and portrait/metadata layers nudged to sit between the two.
  The differential-depth feature itself (decorative measurably slower than content) is preserved — only the
  magnitude of the slowest end's lag was corrected.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed, zero errors. `pnpm test`: 39/39 applicable tests passed (1 pre-existing,
  unrelated skip — "a built client bundle contains neither a token nor a GitHub API host" — requires a `dist/`
  build, not present until a build is run; not a regression). `pnpm exec vite build`: succeeded.
- **Playwright-driven Chromium against the fixture-mode dev server (this round's own measurement, simulated input,
  not physical trackpad/mouse):**
  - `requestAnimationFrame` callback-duration instrumentation during slow/normal/fast synthetic wheel scrolling:
    avg 0.4–0.6ms, p99 ≤1.6ms, max 1.9ms — confirms the engine's per-frame JS cost was never the bottleneck, before
    or after this fix.
  - Settle-time measurement (poll `--scene-y` after a scroll-position jump until it stops changing): `.hero-grid`
    settled in 384ms after the fix, matching the ≈357ms the new `0.13` damping predicts, versus the ≈600ms the
    prior `0.08` value implied.
  - Re-ran the Experience year-click, About principle-tab-click, reduced-motion (0 non-neutral `.scroll-layer`
    transforms among 91), mobile-width (no horizontal overflow), and full-page-scroll (0 layers with non-finite
    opacity) checks from the 2026-10-04 entry: all still pass identically after this change.
- **Not performed:** physical trackpad/mouse/touch input, cross-browser/device certification, a measured
  frame-rate recording on real hardware. The user is asked to confirm the feel directly; this round's verification
  is simulated/headless plus the settle-time math, not a physical-device judgment call.

### Notes

- Raw rAF-interval frame timing (as opposed to the callback-duration instrumentation above) was tried first and
  discarded as a signal: even `about:blank` with nothing running showed ~17ms average frame time and roughly half
  of frames over 16.7ms in this sandboxed/headless environment, meaning that metric mostly reflects this
  container's own vsync/compositor jitter, not the app. The callback-duration and settle-time measurements above
  are the ones actually attributable to the app's own code.

## 2026-12-03 — Phase 1a: absent fields render nothing, one architecture diagram, product framing

### Added

- Two tests in `tests/stack-bricks.test.mjs` that render `ProjectDetail` directly: a project with a graph-shaped
  case-study visual renders the `CaseStudyDiagram` and no `architecture-flow` strip, while a project without one
  keeps the strip; and a bare project renders none of the eight placeholder words and no strip. Both failed on the
  previous code and pass now.
- `ProjectNarrativeView` (normalized narrative: every field optional except `architecture`) in
  `src/app/domain/portfolioProject.ts`.

### Changed

- Content/data structure (protected): `PortfolioProject.metadata.description/year/category/role` are optional and
  `normalizePortfolio` no longer fills missing fields with the literal field names. The authored source contract
  (`ExistingProjectNarrative`) is unchanged.
- Root `portfolio.json` Projects section copy: eyebrow "Products", title "Products I’ve built and shipped.", note
  "What each product solves, how it is built, and the decisions behind it." Anchor `#work` and index "01" unchanged.
- `ARCHITECTURE.md` and `REGRESSION_CHECKLIST.md` updated for the absent-field behaviour, the single-diagram rule and
  the phased full-stack direction.

### Fixed

- Placeholder words: a pinned repository without editorial metadata (FounderX today) showed "summary", "year",
  "category", "role", "problem", "constraints", "decision" and "result" as visible copy. `ProjectRow` and
  `ProjectDetail` now omit each element whose value is absent.
- Duplicate architecture: a project with graph-shaped `caseStudyContent` visuals (SynthGraph; Northstar in the
  fixture) showed the same system twice, as the narrative strip and the interactive graph. The strip now renders only
  when no graph visual exists.

### Preserved

- Five `data-story-step` chapters, the sticky chapter rail and its `IntersectionObserver`, `ArchitectureDiagram` and
  `CaseStudyDiagram` interaction, overlay portal/body lock/Escape/focus restore, row hover and sticky behaviour,
  every motion value and the scene engine, reduced motion, and responsive layout. No CSS changed.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed. `pnpm test`: 42/42 passed. `pnpm exec vite build`: succeeded.
- Playwright-driven Chromium against the fixture dev server (simulated input): Northstar opens with the graph and no
  strip; Code Sentinel opens with the strip; body lock applies and Escape closes and unlocks both; no console errors;
  no horizontal overflow at 390 px; reduced-motion load clean. Scroll raster cost unchanged (≈495 ms vs ≈502 ms over
  the same 60-step wheel run).
- **Not performed:** physical trackpad/mouse/touch, cross-browser checks, and a production-mode run against the real
  pinned repositories (FounderX's sparse rendering was verified through the bare-project test, not the live data).

### Notes

- Paper texture was prototyped and **not shipped**. Measurements over the same 60-step wheel run:
  grain as a `background-image` on paper surfaces raised scroll raster from ≈495 ms to ≈980 ms (bitmap) or ≈1730 ms
  (SVG turbulence) and paints from ≈120 to ≈570; a fixed `body::before` overlay is free on scroll but darkens the
  paper (244 → ≈238) and drops `--muted` text to ≈4.30:1, below WCAG AA; a `soft-light` overlay is free but
  invisible on paper and hazes the dark sections (29 → 37–41). Deferred to an explicit decision.
- FounderX remains sparse until its `portfolio.json` is restored in its own repository (that repository was not
  modified).

## 2026-12-03 — Phase 2a: project case-study URLs, link rows, browser test suite

### Added

- `src/projectRoute.ts` (pure path helpers) and `useProjectRoute` in `App.tsx`: each project has a URL,
  `/projects/<slug>`, and the URL decides which project the existing `DetailOverlay` shows.
- `vercel.json` rewrite of `/projects/:path*` to `/index.html` so direct links and refreshes load the app.
- Committed Playwright suite: `playwright.config.ts`, `e2e/project-routes.spec.ts`, `e2e/overlays.spec.ts`,
  `pnpm test:e2e`, `@playwright/test` 1.63.0 (dev only) and a CI job `e2e`. Desktop (1440×900) and mobile
  (390×844, touch) projects against the fixture-mode dev server.
- Offline tests: path helpers round-trip under `/` and a non-root base and reject malformed paths; rows render as
  links to their routes; modified clicks are not prevented; the Vercel rewrite is present.

### Changed

- Projects interaction (protected, user-authorized as part of the approved Phase 2): `ProjectRow` is an
  `<a href>` instead of a `<button>`. A plain click still opens the overlay in place; cmd/ctrl/shift/alt and middle
  clicks open the project in a new tab natively. Enter activates the row; Space no longer does (native link
  semantics).
- Opening a project pushes its URL and sets the tab title; Close, Escape and Back all return to the index.
- `.project-row` gets `cursor: inherit` so the link shows no native pointer over the custom cursor, as the button did.
- `STABILITY_CONTRACT.md` (Projects), `ARCHITECTURE.md` and `REGRESSION_CHECKLIST.md` describe the routed behaviour.

### Fixed

- None.

### Preserved

- `DetailOverlay` code, body lock, focus capture/restore and Escape handling; the Experience and Services overlays
  (unrouted, URL never changes); row markup, scroll layers, hover composition, sticky rows and mobile layout; `#`
  navigation; analytics payloads (the adapter already strips paths); the scroll engine and all motion values.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed. `pnpm test`: 44/44 passed (with a built `dist/`, so the bundle token scan ran).
  Offline fixture build (`vite build`): succeeded.
- `pnpm test:e2e` against the fixture dev server: 20 passed, 2 skipped by design (modifier clicks and `#` nav links
  are desktop-only, run on the desktop project); route tests repeated 5× and the full suite 3× in parallel with no
  failures; also passed once starting its own server
  as CI does. Covers row click → URL/title/body lock → Escape (URL, scroll position, focus); Back/Forward/Close;
  double Escape; direct link + refresh + close landing on the focused row; unknown slug; modified/middle clicks not
  prevented and plain click handled; `#` nav after closing; reduced motion; no horizontal overflow; Experience and
  Services overlays leave the URL alone; no console errors.
- Ad hoc Playwright checks: the `<a>` row computes the same layout as the button (grid, sticky, 235 px, ink colour,
  no underline, `cursor: none` on desktop); Enter opens and Escape returns focus to the row.
- **Not performed:** physical trackpad/mouse/touch, cross-browser (Chromium only), and the deployed Vercel rewrite
  (verified by configuration only until the next deploy).

### Notes

- An end-to-end check that a real cmd-click renders the project in the new tab was dropped: headless Chromium
  sometimes never starts navigating a background tab under parallel load. The suite asserts the contract that
  decides it (the click is not default-prevented and the link's `href` is the project URL), and the direct-link test
  covers rendering at that URL.

## 2026-12-03 — Phase 2b: four-chapter case study

### Added

- Offline tests: a detail renders exactly four `data-story-step` chapters with a four-item rail, each chapter carries
  its own `sectionLabels[i]`, and content lands in the chapter that owns it (evidence and problem → 1, diagram → 2,
  decision records and implementation → 3, result → 4); the contract rejects five steps.
- E2E: the rail advances through all four chapters as the overlay scrolls, and back, without moving the page.

### Changed

- Case-study contract and presentation (protected, user-authorized in the approved Phase 2 plan):
  `projectDetail.storySteps` and `caseStudyLabels.questions` are fixed at four (were five). Chapters are now
  Thesis & context (former Overview + Problem), System architecture, Decisions & trade-offs (decision statement and
  decision records first, then implementation and technical surface), Verification & outcomes (former Result).
- `narrative.decision` moved from inline framing in Architecture to the statement of Decisions & trade-offs.
- Root `portfolio.json` and the fixture use the new rail labels, section labels and questions.
- `ARCHITECTURE.md`, `REGRESSION_CHECKLIST.md`, `MOTION_SYSTEM.md` describe four chapters.

### Fixed

- The Problem chapter was labelled with the Architecture section label ("02 / System architecture") because the five
  chapters shared four section labels; each chapter now has its own label.

### Preserved

- Every field that rendered before still renders, once; the rail, its `IntersectionObserver` and sticky/horizontal
  layouts; `ArchitectureDiagram` and `CaseStudyDiagram` interaction; all scroll-layer values; overlay lifecycle and
  project routes. No CSS changed.

### Regression Testing

- `pnpm exec tsc --noEmit`: passed. `pnpm test`: 46/46 passed. `pnpm test:e2e`: 22 passed, 2 skipped by design
  (repeated 2×).
- Screenshots of Northstar at 1440 px and 390 px: all four chapters, the merged problem/context/constraints block,
  the horizontal mobile rail; no horizontal overflow in the page or the overlay.
- **Not performed:** physical-input checks; production data (SynthGraph etc.) was not rendered locally.

### Notes

- Production builds validate the root `portfolio.json` from the default branch against the code being built, so this
  contract change must reach `main` as one commit with its data; a preview build of this branch against an older
  `main` fails closed (the last good deployment stays live).

## 2026-12-03 — Phase 2c: share pages and cards

### Added

- `scripts/share-pages.ts`, run at the end of `pnpm build` (and in CI's offline build): per-project
  `dist/projects/<slug>/index.html` with its own title/description/canonical/OpenGraph/Twitter tags, a rewritten
  `dist/index.html`, and a 1200×630 PNG card per page in `dist/og/`. Dev dependencies `satori` 0.63.2,
  `@resvg/resvg-js` 2.6.2, `@fontsource/inter` 5.2.8 (build-time only).
- `indexTitle`/`projectTitle` in `src/projectRoute.ts`, shared by the app and the build.
- `tests/share-pages.test.mjs`: tag replacement/escaping/no duplicates, shell untouched, no guessed host without an
  origin, origin precedence and https rule, one page per visible project plus index from normalized data, absent
  fields stay absent on cards, real PNGs at 1200×630 written for every page.

### Changed

- The deployed page title was the Vite template's "Figma Make App"; it is now `<name> · <role>`, and the app keeps
  it in sync (project title while open, index title otherwise).

### Fixed

- Closing a directly loaded project would have restored the project's own title (the document's starting title);
  the app now sets the index title explicitly. Covered by the direct-link e2e test.

### Preserved

- The client bundle (no new runtime dependency), routing, overlay lifecycle, `robots: noindex`.

### Regression Testing

- `pnpm exec tsc --noEmit` and the CI script type-check (now including `scripts/share-pages.ts`): passed.
  `pnpm test`: 51/51 passed. `pnpm test:e2e`: 22 passed, 2 skipped by design.
- Fixture build + share step: 5 pages and 5 cards written in ~2 s; cards inspected visually (title, description,
  category, byline, year; nothing clipped).
- **Not performed:** a production build with real data (needs the GitHub token, only on Vercel), and link-preview
  validators against the deployed URLs.

### Notes

- Set `SITE_URL` in Vercel if the site uses a custom domain; otherwise cards point at the `*.vercel.app` production
  domain Vercel provides.

## 2026-12-03 — Content source: GitHub removed; content lives in this repository

### Added

- Root `portfolio.json` now carries every project (`projects[]`: SynthGraph, ParkRabbit, Eber, FounderX with
  `metadata.order` 1–4), copied once from each repository's `portfolio.json` at its current default-branch revision
  (SynthGraph `d19e4b0`, ParkRabbit `551f2a2`, Eber-app `b7294dd`; FounderX has none, so only its title, as before).
- `scripts/build-content.ts` (`pnpm content`, `pnpm content:fixture`, `pnpm dev:content`): validates and writes
  `src/app/generated/portfolio.json`.
- `tests/content-pipeline.test.mjs`: the real document is production-valid and placeholder-free; fixture content and
  placeholder identity cannot be published; malformed/incomplete/legacy content and a missing résumé fail; projects are
  added/removed/hidden/reordered by data only; no GitHub source, token or client network request remains; the bundle
  has no token-shaped strings; rendering makes zero requests.

### Changed

- Build/data pipeline (protected; requested by the owner): `pnpm build` = content → vite build → share pages, with no
  token or network. `VITE_PORTFOLIO_DATA_MODE` is `snapshot | fixture` (was `github | fixture`). The generated file is
  `src/app/generated/portfolio.json` (was `githubPortfolio.json`). `normalizePortfolio`/`createPortfolioRepository`
  take only the document; project order comes from `metadata.order`.
- CI runs the real production build (`pnpm build`) instead of an offline fixture build.
- `ARCHITECTURE.md` (new current-state section; GitHub sections marked historical), `PRIVACY.md`, `.env.example`
  (only optional `SITE_URL`), and both architecture plans (no GitHub; email + passkey sign-in; publish by rebuild).

### Removed

- `scripts/sync-github.ts`, `scripts/github-source.json`, `scripts/portfolio-contract.ts`, the `PORTFOLIO_GH_TOKEN`
  requirement, `.github/workflows/scheduled-deploy.yml`, `RepositoryProject` and the repository-snapshot validator,
  `tests/github-activation.test.mjs` and the GitHub-specific content-architecture tests.

### Preserved

- Everything visitors see. A parity check normalized today's GitHub data (from read-only clones of the four
  repositories) with the previous code and the new repository content with the new code: identical portfolio objects
  apart from the new explicit `order` field. Slugs and `/projects/<slug>` URLs are unchanged.

### Regression Testing

- `pnpm exec tsc --noEmit` and the script type-check: passed. `pnpm build` (production, no token): 4 projects, 5 share
  pages. `pnpm test`: 41/41 passed (bundle scan ran on the production `dist/`). `pnpm test:e2e`: 22 passed, 2 skipped
  by design. `pnpm dev:content` in Chromium: SynthGraph, ParkRabbit, Eber, FounderX rows; `/projects/synthgraph` opens
  with its diagram; no console errors.
- **Not performed:** the Vercel deployment itself (next push to `main`).

### Notes

- After deploying, `PORTFOLIO_GH_TOKEN` can be deleted from the Vercel project settings, and the `VERCEL_DEPLOY_HOOK`
  GitHub secret used only by the removed scheduled workflow can be deleted too.
- Editing content until the dashboard exists means editing `portfolio.json` here; the project repositories'
  `portfolio.json` files are no longer read.

## 2026-12-03 — Backend and dashboard (v1)

### Added

- `apps/api`: NestJS 11 + PostgreSQL API (four commits: foundation; passkey + email-code sign-in; content drafts,
  preview, publish and build snapshot; dashboard integration). Migrations, typed fail-fast config, problem+json errors,
  helmet, rate limits, revision history, deploy-hook publishing, `portfolio.json` import/export.
- `admin/`: the owner-only dashboard (`/admin/`): passkey setup and sign-in with email-code backup; projects list
  (order, visibility, create); project editor (basics, links, case study JSON with live validation by the site's own
  rules, settings, delete); site-content editor per section; publish page with history and retry; account page
  (passkeys, sign out); `/admin/preview.html` renders the real site from drafts.
- `scripts/build-content.ts`: `PORTFOLIO_SOURCE=api` and `shadow`; `src/app/application/canonicalJson.ts` shared by
  the API and the build.
- `docker-compose.yml`, `apps/api/.env.example`, `apps/api/README.md` (local run and Render + Neon + Vercel deploy),
  `vercel.json` security headers for `/admin`, CI job `api` (PostgreSQL service).

### Changed

- Build/config (protected): Vite gains the two dashboard entries and a development `/api` proxy; the workspace gains
  `apps/api`; `validateGeneratedPortfolio` accepts snapshots published from the dashboard. Root `tsconfig.json`
  includes `admin/`.

### Fixed

- None.

### Preserved

- The public site: no component, route, motion, style or content changed; `portfolio.json` remains the default build
  source until the owner switches to `api`.

### Regression Testing

- `pnpm test:api`: 16/16 against PostgreSQL 16 (setup, passkey sign-in with real WebAuthn signatures and its
  rejections, email codes incl. lockout and rate limits, CSRF/Origin, publish atomicity, deploy-hook retry, import →
  publish → snapshot renders identically to `portfolio.json`).
- `pnpm test:e2e:dashboard`: 6/6 in Chromium with a virtual authenticator and a real API.
- `pnpm test`: 44/44; `pnpm test:e2e`: 22 passed, 2 skipped by design; `pnpm build`: public site unchanged, dashboard
  in separate bundles (`admin` JS ≈ 10 KB gzip); type checks (root, scripts, API) pass.
- Live check: `PORTFOLIO_SOURCE=api` built from a dashboard snapshot; `shadow` failed at exactly the field edited in
  the dashboard.
- **Not performed:** a deployed API (needs the owner's Render/Neon/Resend accounts), real Touch ID / Windows Hello
  hardware (virtual authenticator only), Safari/Firefox.

### Notes

- Not built yet from the plan: events/Field Log, sandbox, note enrichment, image/résumé uploads.

## 2026-12-03 — Containerized application

### Added

- `apps/api/Dockerfile` (API; Node 22 Alpine runtime, non-root, health check), `docker/web.Dockerfile` +
  `docker/nginx.conf.template` (site + dashboard on unprivileged nginx with the `vercel.json` routing and headers and a
  same-origin `/api` proxy), `.dockerignore`, full-stack `docker-compose.yml` (postgres + api + web), CI job `docker`.

### Changed

- `docker-compose.yml` now runs the whole application; `docker compose up -d postgres` still starts only the
  development database (now bound to 127.0.0.1).

### Fixed

- None.

### Preserved

- Vercel deployment, the public site, the API and the dashboard are unchanged; containers are an additional way to run
  them.

### Regression Testing

- Built both images and ran `docker compose up` here: all three containers healthy; through nginx on :8080 the home
  page, `/projects/synthgraph` (own title), unknown-slug fallback, `/admin` redirect and `/admin/` headers, immutable
  asset caching and the `/api` proxy (status and readiness) all behave as intended.
- Dashboard flow in Chromium (virtual passkey) against the containers: setup → import → edit → publish, no page errors.
- Rebuilt the web image with `PORTFOLIO_SOURCE=api`: built from the dashboard snapshot, the edit appears on the
  rebuilt page, and the build token appears in neither the image history nor its files.
- Image sizes: web 75 MB, API 328 MB (mostly the Node runtime).
- Follow-up fix: the first CI `docker` run failed at `docker compose build` because Compose's bake builder refuses
  `build.network: host` without `--allow=network.host`. Host networking is only needed to build the web image from the
  API running in the same stack, so it moved out of the compose file into a documented `docker build --network host`
  command (the exact command verified above).
- **Note:** this sandbox's network proxy re-signs TLS, so local builds here used a temporary copy of each Dockerfile
  with the sandbox CA added to the build stages; the committed Dockerfiles carry no CA changes and are verified
  unmodified by the CI `docker` job.

## 2026-12-03 — Containers: website on port 8090 by default

### Changed

- `docker-compose.yml` publishes the website on host port **8090** (was 8080) and accepts `PORTFOLIO_PORT` to pick
  another; the API's expected origin (`PUBLIC_SITE_ORIGIN`) follows the chosen port so passkeys and the Origin check
  keep working. nginx still listens on 8080 inside the container. CI smoke tests and `apps/api/README.md` updated.
- Reason: on the owner's Windows machine port 8080 is held by a system service (`AgentService.exe`), so the browser
  reached that service instead of the portfolio and kept loading.

### Regression Testing

- `docker compose config` renders port 8090 and origin `http://localhost:8090` by default, and both follow
  `PORTFOLIO_PORT`; the running stack serves the site, dashboard, API and an Origin-checked passkey request on 8090.

## 2026-12-03 — Schema-driven rebuild: new contracts (M0)

### Changed

- Owner decision: rebuild the website as a schema-driven application (design tokens, component registry, JSON pages
  and routes, Zod validation, declarative actions) while keeping the current visual identity; motion stays, expressed
  as tokens. The owner explicitly authorized retiring the old "protected baseline" contracts.
- New `SCHEMA_DRIVEN_ARCHITECTURE.md` (layers, node contract, registry, actions, motion tokens, validation, rules).
- `AGENTS.md`, `STABILITY_CONTRACT.md` and `CHANGE_PROTOCOL.md` rewritten around the new architecture. The quality bars
  for visuals, interaction, motion, performance, responsiveness and accessibility carry over.
- `STABLE_BASELINE.md`, `MOTION_SYSTEM.md` and `REGRESSION_CHECKLIST.md` marked as historical reference.

### Regression Testing

- Documentation only; no code changed.

## 2026-12-03 — Schema-driven rebuild M1: design tokens

### Added

- `config/theme.json`: every colour, font, type size, letter-spacing, line-height, spacing step, radius, global layer
  and motion timing of the site, generated from the values the stylesheet used.
- `src/schema/theme.ts` (Zod validation, rejects anything that is not a plain token value) and `src/engine/theme.ts`
  (theme → CSS custom properties; `applyTheme`). New dependency: `zod` 4.6.7.
- `design-tokens` Vite plugin: injects the tokens into every page's `<head>` at build/dev time, so the first paint has
  them; the app re-applies the validated theme at runtime.
- `tests/design-tokens.test.mjs`: the stylesheet may use only tokens; every token it references exists; themes cannot
  inject CSS.

### Changed

- `src/index.css`: 307 raw values replaced by `var(--…)` tokens; `:root` holds runtime state only. Two pairs of
  hairline colours that differed by 1/255 in one channel (`#555550`/`#555551`, `#454541`/`#454542`) were unified.
- The navigation's transition lists `-webkit-backdrop-filter` explicitly (the minifier no longer adds the prefix for
  values that contain variables).
- Share cards read their colours from the theme.
- `STABILITY_CONTRACT.md` spells out the token rule and its allowed exceptions.

### Regression Testing

- Before/after comparison of production builds in Chromium, desktop 1440×900 and mobile 390×844, with and without
  reduced motion. Computed styles of every element (and pseudo-element) on the home page and a case study:
  identical except the two unified hairline colours. Full-page reduced-motion screenshots: pixel-identical. Viewport
  screenshots at eight scroll positions: identical where motion is settled; the remaining differences sit in the hero
  and mid-scroll scenes, and appear between two captures of the unchanged baseline too (load-time parallax state).
- `tsc`, 49 unit tests, build, 22 e2e tests pass.

## 2026-12-03 — Schema-driven rebuild M2: registry, renderer, actions, router

### Added

- `config/site.json` (routes, chrome, analytics) and `config/pages/home.json`: the home page as a node tree.
- `src/schema/node.ts`, `site.ts`, `analytics.ts`: Zod schemas for nodes, actions, routes, pages, analytics events.
- `src/engine/`: `SchemaRenderer` (recursive, per-node fallback and error boundary), `SiteRenderer` (shell),
  `actions` (dispatcher), `router` (history router over `site.routes`), `bindings`, `motion` (motion tokens), `assets`.
- `src/registry/componentRegistry.ts` with 18 components in `src/blocks/`, `src/chrome/`, `src/primitives/`.
- `site-schema` Vite plugin: an invalid site or page fails the build with the exact path.
- `tests/schema-engine.test.mjs` (10 tests) and `tests/helpers/app.mjs` (loads the real module graph for tests).

### Changed

- `src/App.tsx` is a thin entry; all composition, routes, overlays and analytics wiring are JSON.
- Hard-coded design values moved to JSON props: project visual travel `[44, 52, 48, 58]`, the initially selected
  principle, the `top` anchor.
- Service rows' `reveal` class follows the motion token (still never selection).
- Existing tests now inspect all presentation files; the motion-bound checks read `m.layer({...})` declarations.

### Regression Testing

- Normalized DOM (attributes sorted, runtime style variables stripped) of the production build compared with the
  previous build: identical for the home page, experience overlay open/closed, service overlay, in-app project open,
  and a directly loaded project URL. Titles, URLs, unknown-slug fallback and focus return after closing a direct URL
  are identical; only the internal history-state key changed.
- No console errors or warnings on the built site (home, project URL, overlay open/close).
- `tsc`, 59 unit tests, build, 22 e2e tests, 6 dashboard e2e tests and 16 API tests pass.

## 2026-12-03 — Design documents: owner's hosting and sign-in decisions

### Changed

- `highLevelArchitecture.md` and `lowLevelArchitecture.md` record the owner's decisions: Render free (API) + Neon free
  (database) + Vercel (site), API kept awake by UptimeRobot, one-button passkey sign-in with an email magic link as
  backup and for enrolling the first passkey, Brevo for email, no custom domain yet, and the dashboard as the single
  place for all site data. Marked as planned where the built v1 differs (6-digit email code, Resend, setup token).

### Regression Testing

- Documentation only; no code changed.

## 2026-12-03 — T0.1: design documents marked up after the rebuild

- `highLevelArchitecture.md` and `lowLevelArchitecture.md`: statements made obsolete by the schema-driven rebuild
  (`packages/contracts`/`engines`, frozen frontend systems, the old phase table, public-site change table) are
  corrected or marked superseded with pointers to `SCHEMA_DRIVEN_ARCHITECTURE.md` and `taskList.md`. Docs only.

## 2026-12-03 — T0.2: content model v2 designed

- `lowLevelArchitecture.md` §20: dated experience/education with derived display text, content-defined disciplines
  tagged on projects, skills linked to project slugs, events, evidence levels, CV asset storage, snapshot v2 and the
  migration plan. §3.4 marked superseded. Docs only.

## 2026-12-03 — T0.3: pages and navigation designed

- `SCHEMA_DRIVEN_ARCHITECTURE.md` §7: routes for `/projects`, `/experience`, `/about`, `/contact`, `/events` and a
  not-found page alongside the unchanged home page; overlay routes that keep the page behind them; data-driven
  navigation; focus, announcement and scroll restoration on route change; new primitives; per-route share pages and
  hosting fallbacks. Docs only.

## 2026-12-03 — T0.4: new sections designed

- `SCHEMA_DRIVEN_ARCHITECTURE.md` §8: "How I engineer" evidence matrix, Events / Field Log, shared evidence label,
  placement on home and pages, default copy; node field `visibleWhen`; highlights may name a discipline (§20). Docs only.

## 2026-12-03 — T0.5: dashboard v2 designed

- `lowLevelArchitecture.md` §12 rewritten: declarative form engine validated by the shared Zod schemas, one-button
  sign-in and magic-link screens, a screen per content type (profile, experience, education, skills, disciplines,
  wording, projects, events, files, design, pages, publish, account), API additions, test plan. §5.4's admin route
  table now matches the built API. Docs only.

## 2026-12-03 — T1.1: magic-link sign-in replaces email codes and the setup token

### Changed

- API: `POST /auth/magic-link/request` and `/auth/magic-link/verify` replace the 6-digit email code. Links are 32
  random bytes stored only as an HMAC, single use, valid 15 minutes, and point at the dashboard's Continue page (only a
  click there uses them, so mail scanners that open links sign nobody in). A request never cancels links already sent;
  using one cancels the rest; a link whose owner is no longer `ADMIN_EMAIL` is dead. Limits: 5 per 15 minutes and 20 per
  day per owner, 5 per 15 minutes per IP.
- The first passkey is added after a magic-link sign-in; `ADMIN_SETUP_TOKEN` is gone. `/auth/status` now answers
  `{ passkeys, signedIn }`.
- Migration 0002: `magic_links` table, `email_codes` dropped, sessions created by email codes revoked.
- Config: `MAGIC_LINK_PEPPER` (the old `EMAIL_CODE_PEPPER` name is still accepted); `EMAIL_OUTBOX_FILE` lets the
  localhost console email adapter write messages to a file for browser tests.
- Dashboard: one **Sign in** button (disabled with an explanation until a passkey exists), "Use email instead", a
  Continue page for links (also when the link opens in a tab already showing the dashboard), and "Add this device"
  right after a link sign-in. A link opened in a signed-in tab is dropped from the address bar.
- Docs: `apps/api/README.md`, `ARCHITECTURE.md`, both design documents, `.env.example`, CI.

### Regression Testing

- API: 16 tests (rewritten auth tests: no-session enrolment refused, enumeration, hashed storage, Continue-page link,
  single use, requests cannot cancel a sent link, using one cancels others, expiry, changed admin email, limits).
- Dashboard e2e (6, virtual authenticator, real API): link sign-in → Continue → add passkey → import → edit → publish
  → preview → sign out → one-button sign-in; a used link is refused in a signed-out browser.
- `tsc` (site, dashboard, API), 59 unit tests, build, 22 site e2e tests.

## 2026-12-03 — T1.2: Brevo email adapter

### Added

- `BrevoEmail` (Brevo transactional API, `api-key` header, plain-text body, 10 s timeout; failures report the HTTP
  status only). `EMAIL_TRANSPORT` is `console | brevo | resend`; **https origins now default to `brevo`** (was
  `resend`; nothing is deployed yet, and `EMAIL_TRANSPORT=resend` still works). `BREVO_API_KEY` and `EMAIL_FROM`
  (`Name <address>` or an address, verified as a Brevo sender) are required for Brevo.
- `apps/api/README.md` → "Email (Brevo)": sender verification, API key, the spam-folder note without a domain.

### Regression Testing

- API: 19 tests (new: exact Brevo request shape, failure without leaking body or key, sender parsing; config tests for
  the new transport, defaults and required values).

## 2026-12-03 — T1.3: sign-in screens reviewed for accessibility and wording

- First visit (no passkey yet): the primary button is "Sign in with an email link" instead of a disabled Sign in.
- Focus moves to each new view's first control (email field, Continue, Sign in) or to the "link is on its way"
  status message, never to the page body; each view sets the browser tab title.
- Dashboard inputs: border contrast 1.4:1 → 3.4:1 (`--field-border`), solid focus outline; sign-in buttons and text
  links have 44 px targets; the email field uses `autocomplete="email"`.
- Checked in Chromium at 390 px and 1280 px (simulated input, no physical device). Dashboard e2e (6) passes with new
  focus assertions.

## 2026-12-03 — T2.1: content contract ported to Zod

- `src/schema/content.ts`: the whole content contract (site document, generated snapshot, project metadata, case
  studies, technical visuals) as Zod schemas, with `contentError` keeping the `<source>.<path>: <message>` wording.
  `portfolioContract.ts`, `repositoryContract.ts` and `projectContentContract.ts` are now thin wrappers (≈360 lines of
  hand-written validators removed); every caller is unchanged. Project-metadata errors now use the same path style
  as the rest (`projects.x.title: …` instead of `projects.x: $.title …`).
- Equivalence: a differential run of 4,640 mutations of `portfolio.json` and the fixture (delete, empty, wrong type,
  unknown key at every path) — old and new validators accept/reject identically. 59 unit, 19 API, 22 site e2e and
  6 dashboard e2e tests pass; build passes.

## 2026-12-03 — T2.2: dates instead of text (content schemaVersion 3)

- Experience stores `start`/`end` (`YYYY-MM` or `YYYY`, `end: null` = ongoing) and `technologies[]`; education stores
  `start`/`end`/`endIsExpected`; labels gain `present` and `months`. The normalizer derives the period text, the
  technology line and the years, sorts experience newest first, and exposes `currentPosition`
  (`src/app/application/periods.ts`, `normalizePortfolio.ts`).
- `src/app/application/upgradeContent.ts` upgrades v2 → v3 (fails loudly on unreadable periods); used by
  `scripts/migrate-content.ts` (run once on `portfolio.json` and the fixture), the API import endpoint (older exports
  still import) and API migration 0003 (stored sections).
- Verification: every authored period round-trips text → dates → identical text; production build DOM identical to the
  baseline on home, overlays and project routes; 65 unit, 20 API (new: v2 import, migration 0003), 22 site e2e and 6
  dashboard e2e tests pass.

## 2026-12-03 — T2.3: disciplines, project tags, linked skills, evidence levels

- Content: a `disciplines` list (initially frontend, backend, testing, software design, architecture, system design,
  DevOps — editable content); projects and experience entries carry discipline tags; highlights may be
  `{text, evidence, discipline?}` (`verified | author_reported | prototype`); labels gain `evidence` words.
- "Used in" is a list of `{project: <slug>}` or `{label: <text>}`; the site shows the project's current title, and
  leaves out references to hidden or deleted projects (hiding a project never blocks publishing). Visible change:
  "Founder X" now reads "FounderX", the project's actual title, on the stack wall.
- Upgrade (`completeContentModel`, idempotent): first-pass project tags from each project's own stack, highlights and
  case study (for the owner to review), title-matched project references. Run on `portfolio.json` and the fixture;
  API migration 0004 applies it to stored content and adds the `disciplines` section; the dashboard lists it.
- Verification: 69 unit tests (new: reference rules, hidden/deleted projects, title rendering, evidence highlights,
  tagging), 21 API tests (new: migration 0004), 22 site e2e, 6 dashboard e2e; production DOM identical to the
  baseline except the "FounderX" spelling.

## 2026-12-03 — T2.4: events (Field log) content type

- Content: `events[]` (hackathon, talk, competition, workshop, other; real ISO dates; organizer, location, role, what
  was built, outcome with evidence level, HTTPS links, related project, disciplines), validated with the whole site;
  shown newest first; a related project that is hidden or deleted is not linked. The real site has no events yet; the
  fixture has two for tests and development.
- API: migration 0005 (`events` table, draft/published rows); `GET/POST /admin/events`, `GET /admin/events/:slug`,
  `PUT /admin/events/:slug/draft` (If-Match), `DELETE …/draft`, `DELETE /admin/events/:slug`; events are part of
  compose, preview, import, export and the atomic publish; the overview lists them and counts their drafts and
  published deletions as pending changes.
- Verification: 70 unit tests (new: event rules, order, hidden project), 22 API tests (new: event lifecycle), 22 site
  e2e, 6 dashboard e2e; build passes.

## 2026-12-03 — T2.5: CV upload

- The API stores an uploaded CV PDF (migration 0006, `assets` table). Upload limits: 5 MB, the bytes must start with `%PDF-`, and the filename is cleaned up.
- New routes:
  - `POST /admin/assets`, `GET /admin/assets` and `DELETE /admin/assets/:id`. Delete returns 409 while the CV still links the file.
  - `GET /public/assets/:id`: needs the build token and serves only the file the latest publish links.
- `resume` can now be `{label, asset}`. In api mode the build downloads that file into `public/files/`, after checking its size and sha256. In repository mode, an asset-based CV fails the build.
- Tests: API upload, publish and download; the build download, including a tampered file and clean-up of stale files. Checks run: tsc, 71 unit, 23 API, build.

## 2026-12-03 — T3.1: page primitives

- New registered primitives for the separate pages (SCHEMA_DRIVEN_ARCHITECTURE.md §7.5):
  - `page_header`: a focusable `<h1>` with eyebrow and intro.
  - `page_links`: a row of page links, with `aria-current` on the current one.
  - `text_link` and `not_found`.
- Each link is a real `<a href>` that reports `onNavigate`, so modified clicks keep native behaviour.
- Styles use tokens only. Nothing renders them yet; the pages come in T3.2.
- Checks: tsc, 72 unit tests, build.

## 2026-12-03 — T3.2: separate pages and navigation

- New routes, each a JSON page built from existing blocks plus the T3.1 primitives:
  - `/projects`, `/experience`, `/about`, `/contact`.
  - A not-found page for any other path (`site.notFound`).
- Page copy lives in a new content key, `pages`, so it can be edited in the dashboard. It defaults through `completeContentModel` and API migration 0007.
- `/projects/:slug` is now an overlay route: the case study opens over the page it was opened from, and closing returns there. The project overlay moved from the home page to the site chrome.
- Navbar: on the home page the links scroll to sections as before; on other pages they open that section's page and mark it with `aria-current`.
- A "Pages" link row was added above the footer on every page. It is the only DOM change on the home page, apart from the moved overlay and a live region.
- On a route change, the shell:
  - scrolls to the top (or to the hash target);
  - restores the saved scroll position on Back/Forward;
  - moves focus to the `<h1>`;
  - announces the new title in a polite live region.
- Checks: tsc, 72 unit, 23 API, 39 site e2e (new `e2e/pages.spec.ts`), 6 dashboard e2e, build. The home DOM was compared with the baseline: the only differences are the ones above plus the already-logged "FounderX".

## 2026-12-03 — T3.3: share pages for every route, hosting fallbacks

- The build now writes HTML entries for `/projects`, `/experience`, `/about` and `/contact`, plus `404.html`. Each has its own share card in `/og/pages/`.
- Each entry carries its own title, description, canonical URL and OpenGraph tags. The text comes from the route templates in `site.json` and the content's `pages` copy.
- `404.html` has `noindex` and no canonical URL.
- nginx: `try_files $uri $uri/index.html =404`, and `error_page 404 /404.html`. Vercel needs no change: the static files take precedence and `404.html` is its default not-found page.
- CI's container smoke test now checks every page title and that an unknown path returns 404.
- Verified: unit tests (73) and build. The nginx config was tested against the built `dist/` in the nginx image: all pages 200 with their titles, unknown path 404 with noindex, unknown project slug falls back to the app.
- The web image itself could not be rebuilt in this sandbox (npm certificate error through the proxy); CI builds it.

## 2026-12-04 — T4.1: "How I engineer" (engineering matrix)

- New `engineering_matrix` block on the home page (after the stack) and on `/about` (after the principles).
- Desktop: a real table, disciplines × visible projects.
  - Filled mark = a highlight tagged with that discipline; outlined mark = the project is tagged but has no written evidence yet.
  - Each mark is a 44 px link that opens the case study as an overlay.
  - Hover or focus fills one polite live detail line, which includes the evidence level.
- Mobile: the same marks as a list of linked lines.
- New content (API migration 0008):
  - `sections.engineering` and `sections.events` headings.
  - `labels.legendEvidence`, `labels.legendTagged` and `labels.allEvents`.
  - Section heading `index` is now optional; the new headings are unnumbered.
- With today's real content every mark is outlined, because no highlight names a discipline yet. Adding `discipline` to a highlight in the dashboard fills its mark.
- Checks: tsc, 74 unit, 23 API, 45 site e2e (new `e2e/engineering.spec.ts`, 30/30 on repeat), 6 dashboard e2e, build. Screenshots checked at 1440 and 390 px.

## 2026-12-04 — T4.2: Field log (events)

- New `events_list` block.
  - Dated, ruled rows, newest first: title and place, what was built, then the outcome with its evidence label, a link to the related case study (opens as an overlay) and external links (new tab).
  - Home: a Field log section after Experience with the newest three events and a "View all events" link.
  - `/events` page: every event, with the year shown once per year.
- New generic `visibleWhen` field on nodes and routes. A node or route renders only while its data path holds a value.
  - With no events, the home section, the `/events` route (it falls to not-found) and its share page are all absent.
  - The real content has no events today, so the live site does not change.
- New content: `labels.eventKinds` and `pages.events` (defaults through `completeContentModel` and migration 0008).
- Checks: tsc, 76 unit, 23 API, 51 site e2e (new `e2e/events.spec.ts`), 6 dashboard e2e, build. Screenshots checked at 1440 and 390 px with fixture events.

## 2026-12-04 — T5.1: forms for every site section

- Dashboard form engine (`admin/forms/`).
  - Declarative field specs, rendered as labelled fields.
  - Validation uses the same Zod schema as the site; each error appears next to its field (`aria-invalid` and `aria-describedby`).
  - Save is blocked while a field is invalid. There is an unsaved-changes guard, and a version conflict produces a plain message.
- Every site section is now a form. Sections are grouped under Profile, Experience, Skills and Wording.
  - Lists can be added to, removed from (with a confirmation) and reordered; dates take a "now" toggle.
  - Technologies' "used in" is chosen from the projects, plus free-text places.
  - Interface labels are generated from their keys.
- Raw JSON remains only behind "Advanced", and for three rare structured values: the hero diagram and two case-study panels.
- CV form: no link, a link, or an uploaded PDF. Upload works from the form (`POST /admin/assets`).
- Fixes:
  - `useLoad` ignores superseded responses. React's double effect in development could reset a form the owner had started typing in.
  - Back restores the scroll position captured at `popstate`.
  - The pages e2e test no longer lets Playwright scroll the page before its click.
- Checks: tsc, 80 unit tests (new `tests/admin-forms.test.mjs` checks every form field against the real content), 51 site e2e, 7 dashboard e2e (new: one field edited and saved on every section, the CV link, and a date error shown beside its field), build.

## 2026-12-04 — T5.2: events editor; project disciplines and case-study forms

- Dashboard **Events** screen.
  - The list shows newest first, with the prompt "No events yet. Add your first hackathon, talk or competition." when empty.
  - New events get an address derived from the title.
  - The editor is a form validated by `EventSchema`: kind, title, organizer, place, dates, role, what was built, outcome and evidence, links, related project and disciplines.
  - Draft, discard and delete work like the other content.
- **Project editor** additions:
  - Disciplines to choose from.
  - Highlights with an optional evidence level and discipline. These fill the marks in "How I engineer"; a highlight with neither stays plain text.
  - A "Case study" form covering overview, context, problem, role, constraints, architecture, decisions (with alternatives), implementation, challenges and learnings.
  - Only results, diagrams and case-study links remain JSON.
- Checks: tsc, 81 unit, 51 site e2e, 8 dashboard e2e (new: create an event and a case study, publish, preview shows the event), build.

## 2026-12-04 — T5.3: theme and pages as API documents

- New `documents` table (migration 0009) and owner-only routes:
  - `GET /admin/documents`
  - `GET /admin/documents/:key` and `PUT /admin/documents/:key` (`If-Match`)
  - `DELETE /admin/documents/:key/draft`
  - Keys are `theme`, `site` and `page:<id>`.
- A document with no row is the repository's `config/` default, so nothing changes until the owner edits one.
- Validation: every save and every publish check the whole presentation (drafts over published) with the site's own schemas, including the list of registered component types (`src/registry/registeredTypes.ts`, kept equal to the registry by a test). New pages remain a code change.
- Publish:
  - Document drafts are promoted.
  - The snapshot carries `presentation`, and the hash covers document and presentation together.
  - Snapshots from before this change still build, from `config/`.
- Build:
  - The content step validates the presentation and writes `src/app/generated/presentation.json`.
  - The site (`siteBundle.ts`, theme), Vite's first-paint token injection and the share pages all read it.
  - Development with fixture content renders `config/` directly.
  - A shadow build fails with the exact path when the dashboard's presentation differs from `config/`.
- The draft preview applies the draft theme and pages.
- Hardening: pages can now come from the network.
  - `navigate` accepts only same-site paths.
  - `openExternal` opens only `https:` and `mailto:` links.
  - Link primitives reject `//host` paths.
- API image fixes: it copied only `src/app` although the API imports `src/schema` (and now `config/`), and `zod` was not an API dependency.
- Checks: tsc (site and API), 85 unit, 24 API, 51 site e2e, 8 dashboard e2e, build. The built pages carry the design tokens.

## 2026-12-04 — T5.4: Design and Pages editors

- Dashboard **Design** screen.
  - Tokens are grouped as colours (with a colour picker), type sizes, spacing, motion durations and motion easing.
  - Each value is checked against `ThemeSchema` as you type, so nothing but a colour, length or duration can be saved.
  - Contrast warnings appear when a text/background pair the site uses drops below 4.5 : 1.
  - "Reset to published" discards the draft.
- Dashboard **Pages** screen: for each page, its sections in order, with a Shown toggle and move up/down. Adding new kinds of section stays a code change.
- New generic node field `hidden`: the node stays in the page but is not rendered.
- Preview opens in a new tab. The admin pages keep `frame-ancestors 'none'`, so it is not embedded.
- Finding, logged for the accessibility audit (T6.1): secondary text in the About section (`muted` on `surface-sunken`) is 4.08 : 1, below the 4.5 : 1 minimum.
- Checks: tsc, 87 unit, 51 site e2e, 9 dashboard e2e (new: an invalid colour is refused beside its field; change a colour, reorder and hide a section; the preview shows them; publish carries them), build.

## 2026-12-04 — T6.1: accessibility audit (WCAG 2.1 AA)

- **Method:**
  - axe-core 4.10, WCAG 2.0/2.1 A and AA rules, run in Chromium at 1440 px and 390 px with both the real and the fixture content.
  - Scope: every public page (`/`, `/projects`, `/experience`, `/about`, `/contact`, `/events`, 404); the project, experience and service overlays in their open state; and 16 dashboard screens, signed in and signed out.
  - Keyboard checks: focus stays inside open dialogs; reflow at 320 px.
  - axe-core was downloaded to a scratch folder for the audit, not added as a dependency.
- **Result:** 0 violations after these fixes.

  | Finding | WCAG | Fix |
  | --- | --- | --- |
  | Secondary text on the sunken About background at 4.08 : 1 (About, `/events`, 404 headers) | 1.4.3 | `muted` token #70706b → #686863: 5.08 on paper, 4.60 on sunken, 4.73 on hover. Visually near-identical. |
  | Neighbouring experience years faded to 1.67 : 1 | 1.4.3 | No opacity fade; the hierarchy remains through size and colour (large ink for the active year, smaller muted for the others) |
  | Case-study chapter rail and labels in `gray-111` on dark at 3.34 : 1 | 1.4.3 | Use `gray-142` (5.13 : 1), an existing token |
  | Tab left open dialogs that declare `aria-modal` | 2.4.3 | Tab and Shift+Tab wrap inside the dialog; Escape returns focus to the trigger |
  | Text-only overlay content could not be scrolled by keyboard | 2.1.1 | The overlay scroll area is focusable, with a visible focus outline |
  | Mobile chapter rail scrolled sideways but was neither focusable nor touchable | 2.1.1 | Focusable and touch-scrollable on mobile |
  | Project editor's JSON box had no label | 3.3.2 / 4.1.2 | Labelled |

- New site e2e tests: focus stays inside dialogs and returns to the trigger; no horizontal scroll at 320 px on any page.
- Not done: testing with a real screen reader or on a physical device.

## 2026-12-04 — T6.2: design and performance pass

- **Bundle:**
  - The draft preview (`admin/preview.html`) imported `config/presentation.ts`. The bundler then placed that copy in a chunk the public page also loads, so visitors downloaded it. The preview now uses only the presentation the API returns (−1.3 KB gzip on the public page).
  - Public initial JS is now 127.8 KB gzip (entry 1.4, React and app 90.8, content and schemas 35.6). The pre-rebuild baseline was 86.6 KB.
  - The +41 KB is almost entirely Zod (25 KB core) and the schemas (≈ 11 KB) that the architecture validates with before render. This exceeds the §11 budget (+12 KB), so it is recorded as task 6.2b for the owner, with measured options:
    - `zod/mini` would save ≈ 18 KB.
    - Skipping the build-validated content schema in the browser would save ≈ 8 KB more.
    - Or revise the budget.
- **Images:** the portrait is 51 KB and the share cards are generated at build. Nothing to change.
- **Scroll:** the production build was profiled with four scroll patterns: no long tasks and no console errors. Headless frame times are software-rendered, so they are not meaningful, and a physical device was not tested.
- **Design:** screenshots of every new page and dashboard screen were reviewed at desktop and phone width during tasks 3.2–5.4 and 6.1, and the fixes were made in those tasks.

## 2026-12-04 — T6.3: security review

- The branch was reviewed against `main` with the security-review skill: no high- or medium-severity findings.
- **Checked:**
  - Auth: the new document routes sit behind `AdminGuard` (session, exact Origin, CSRF double-submit), and no CORS is enabled.
  - Data handling: queries use bound parameters, and the document key is checked both in code and by a database constraint.
  - Drafts never reach the build snapshot.
  - Theme token grammar: no `url()`, `</style>` or declaration breakout.
  - Share-page escaping, and route paths are file-name safe (no traversal).
  - Renderer actions and links: site paths and https/mailto only.
  - The build validates and hash-checks the presentation.
  - CV asset endpoint and download filename.
- **Hardening applied** to the two minor notes:
  - `page:constructor` (an inherited object key) no longer counts as an existing page (`Object.hasOwn`).
  - Share-page tags are inserted with a replacer function, so `$'`, `` $` `` or `$&` in owner-written text stay literal.
- Checks: tsc (site and API), 88 unit, 24 API, build.

## 2026-12-04 — Owner decisions: merge with main, JS budget

- `main` carried a parallel implementation of T4.1–T5.4 (PRs #10 and #11).
  - The owner chose this branch's version, so `main` is merged in with this branch's files kept.
  - From `main` only the optional `E2E_PORT` setting for the browser-test server is carried over.
- The public JS budget was raised to ≤ 130 KB gzip (`highLevelArchitecture.md` §11).
  - The measured size is 127.8 KB.
  - `zod/mini` and skipping the build-validated content check in the browser remain options for later.
- Checks after the merge: tsc (site and API), 88 unit, 24 API, 55 site e2e, 9 dashboard e2e, build.

## 2026-12-04 — T6.4: documentation consolidation

- `SCHEMA_DRIVEN_ARCHITECTURE.md`:
  - §1–5 now describe the system as built: layers and sources, the node fields `visibleWhen`, `hidden` and `$route`, the full registry, and validation at every stage.
  - §7 and §8 carry "as built" notes where the result differs from the design.
  - New §9 covers presentation documents and the dashboard.
- `ARCHITECTURE.md` opens with a current-state summary (pages, sources, dashboard, API, validation, accessibility, budget). Outdated statements below it are corrected or marked as superseded.
- `apps/api/README.md` gains a table of what each dashboard screen edits, with its API route, and the corrected test commands.
- The test database defaults (`apps/api/test/helpers.ts`, `playwright.dashboard.config.ts`) now include the compose password, so `pnpm test:api` and `pnpm test:e2e:dashboard` run without extra variables.
- Checks: 88 unit, 24 API, 9 dashboard e2e, tsc.

## 2026-12-04 — T7.1: go-live guide

- New `GO_LIVE.md`: a step-by-step setup in the order the values are needed.
  1. Vercel site
  2. Neon database (direct connection string)
  3. Brevo sender
  4. Render API (Docker runtime; native alternative)
  5. Connect the site to the API: the `/api` rewrite in `vercel.json`, the deploy hook, build variables
  6. UptimeRobot keep-alive
  7. First sign-in and import
  8. Switch the build source `repository` → `shadow` → `api`
- The guide ends with a go-live checklist and a troubleshooting table.
- Checked against the code:
  - variable names and rules in `apps/api/src/config.ts` (secrets ≥ 32 characters, https origin, Brevo requirements);
  - the Docker start and health check;
  - the `/api/health` and `/api/health/ready` routes;
  - dashboard button labels;
  - the export route.
- `apps/api/README.md`: the deploy section points to the guide. It also now recommends Neon's direct connection string instead of the pooled one, and gives a working native build command (pnpm installed explicitly).

## 2026-12-04 — Go live: route /api to the Render API

- `vercel.json` sends `/api/*` to `https://portfolio-2026-5sez.onrender.com/api/*`, ahead of the case-study fallback. The dashboard on `abinashanand.vercel.app` and the API then share one origin, so cookies stay first-party (`GO_LIVE.md` step 5).
- The `vercel.json` test now accepts only `/api` rules that point to an https `onrender.com` service, before the case-study fallback.
- Checks: 88 unit tests, build.

## 2026-12-04 — Redesign planning and agent handoff

- Recruiter-focused redesign planned in `redesignTaskList.md` (Phases A, B, E, D; Phase C design done), with the owner's
  decisions recorded.
- `docs/redesign/`: UX audit (HTML with screenshots and `AUDIT_FINDINGS.md`), three prototypes (`portfolio-concepts.html`,
  `project-concepts.html`, `combined-concepts.html`), `SPEC.md` with measurements, and `HANDOFF.md` for the next agent.
- New `pnpm ux:check` (`scripts/ux-check.mjs`, dev dependency `@axe-core/playwright`): public JS budget, axe WCAG 2.1 AA
  on every page at 1440 and 390 px, page length with and without reduced motion, long tasks while scrolling.
- Baseline run (headless Chromium): 0 long tasks, JS 125.3 KB of 130 KB, colour-contrast failures on `/`, `/projects`
  and `/about` (task A.0). No site code changed.

# 2026-12-04

- R0: Normalized repository-relative test paths across platforms and launched the UX-check preview through Node, fixing Windows tooling compatibility without changing the site. Verified with tsc, 88 unit tests, build, 55 public e2e; UX reported the HANDOFF baseline contrast violations only.
- A.0: Kept principle, education and project-row secondary text at full contrast during scroll states; UX check reports zero axe violations at desktop and phone widths on all public routes.
- A.1: Scoped the projects section's negative top overlap to the home page so the `/projects` heading clears the navbar.
- A.2: Updated portfolio and fixture copy from the audit, removed unnecessary interaction instructions and section numbers, and rendered education date ranges in full. Verified with tsc, 88 unit tests, build, UX (0 violations) and targeted desktop/mobile e2e.
- A.3: Kept section headings and experience text fully opaque through scroll-linked scenes, and set experience/case-study metric labels to at least 14px using ink-readable tokens.
- A.4: Hid projects without a non-empty summary from public rows and marked incomplete projects in the dashboard.
- B.1: Added optional project outcomes and structured headline results to the shared schema, repository content, normalized project view and dashboard editor. API continues to store and validate the metadata in its existing JSONB column, so no SQL migration was needed. Verified with tsc, 91 unit tests, build, shadow parity, UX (0 violations), API (24), dashboard e2e (9); public serial e2e is run immediately before commit.

## 2026-12-05 — B.3: Project outcome rows

- Reworked the shared home and `/projects` list into non-sticky outcome rows. Category/year, outcome, role, stack,
  headline result and case-study link are visible without hover; incomplete projects remain filtered.
- Added Eber's qualitative “Live” result from the existing verified WebSocket tracking highlight. No number was
  inferred or added.
- Verified with TypeScript, 91 unit tests, build, full serial public e2e (61 passed, 3 skipped), and UX check: 0 axe
  violations, 125.3 KB gzip, 0 long tasks. The three-project section measures 1.47 screens on `/projects` and 1.48
  on home at 1440×900. Screenshots, keyboard activation, Escape return and reduced motion were checked in headless
  Chromium; no physical-device testing was performed.

## 2026-12-05 — B.4: Source-linked results

- Added a root `results` list with typed project or experience references, validation that each source exists, and
  defaults for older v3 site documents and API data. Added a dashboard editor with project/role source selectors.
- Seeded results only from the existing verified numeric highlights. No new claims or database migration were added.
- Verified with TypeScript, 92 unit tests, focused API tests (11), dashboard e2e (9), full serial public e2e
  (61 passed, 3 skipped), build and UX check (0 axe violations at both widths, 125.6 KB gzip, 0 long tasks).
  Browser testing used headless Chromium; no physical-device testing was performed.

## 2026-12-05 — RB.0: Reuse the dashboard e2e session

- The dashboard suite now saves the signed-in cookie state after the first visit/passkey test and restores it for the
  dashboard editing tests. The sign-in and sign-out/passkey tests still exercise the real authentication flows.
- Updated the page-order e2e assertion to use the current Experience and Work sections after B.7 removed Engineering
  from the home page; the reorder and publish assertions remain covered.
- Production throttles remain unchanged. The API tests continue to cover the magic-link request limit.
- Verified with two consecutive dashboard e2e runs (9/9 each) and the API suite (24/24, including HTTP rate-limit coverage).

## 2026-12-05 — B.2: Index hero

- Added the schema-validated index hero variant with concise profile facts, conditional CV action, portrait, and rows for
  featured projects with their existing outcomes and results. Added an editor control for the existing featured flag.
- Kept copy and results sourced from repository content; the CV action stays hidden while no resume is published. Added
  the two portrait spacing tokens and ignored the local `.pw-cache/` browser installation.
- Verified with TypeScript, 93 unit tests, build, UX audit (0 axe violations across routes and widths, 126.2 KB gzip,
  0 long tasks), API tests (24), dashboard e2e (9), focused hero e2e (2 viewport runs), and full serial public e2e
  (63 passed, 3 skipped).
  Browser checks used simulated input in headless Chromium; no physical-device testing was performed.

## 2026-12-05 — B.2: Reverify the index hero after RB.0

- Reopened B.2 after the dashboard auth throttling fix. The existing hero met the desktop/phone first-screen criteria;
  expanded its unit test to verify both absent and published resume behavior. No production design or content changes
  were needed.
- Verified with TypeScript, 89 unit tests, build, UX (0 axe violations across routes and widths, 125.8 KB gzip, 0 long
  tasks), focused hero e2e at 1440×900 and 390×844, and full serial public e2e (71 passed, 3 skipped). The hero e2e
  also checks first-result visibility, keyboard activation, Escape dismissal, and reduced motion. Headless Chromium;
  no physical-device testing was performed.

## 2026-12-05 — B.8: Shorten home scroll scenes

- Reduced the Experience runway to 55svh per entry, Education to 90svh, and Contact to 90svh; kept reading layers and
  education progression, and made Contact's decorative grid static. Added the 12-screen desktop cap to `ux:check`.
- Measured home at 11.8 desktop screens versus 14.6 before; phone remains 14.1. Reduced-motion lengths remain 10.4
  desktop and 14.1 phone. UX reports 0 axe violations, 125.8 KB initial JS gzip, and 0 long tasks. TypeScript, 89 unit
  tests, build, focused Experience e2e, and full serial e2e (73 passed, 3 skipped) pass. Browser checks used simulated
  input in headless Chromium; no physical-device testing was performed.

## 2026-12-05 — B.9: Superseded by E.4

- No separate case-study opening implementation was added; E.4 owns the cover, results and full case-study layout, so
  B.9's summary/role/result/stack opening is handled as part of that task.

## 2026-12-05 — B.5: Numbers first

- Added a registered, Zod-validated results block after the home hero. It renders all values from the validated results
  list, with three columns on desktop, two on phones, and source links to project overlays or specific experience entries.
- For a direct project URL, Escape returns focus to the first matching home source link; the new result tile is the target
  when it appears before the project row.
- Added a `hairline` spacing token and a mobile result-value token. Test fixture cases reuse its existing project result,
  benchmark and role start year; no production result values changed.
- Verified with TypeScript, 94 unit tests, build, UX audit (0 axe violations across routes and widths, 126.6 KB gzip,
  0 long tasks), API tests (24), dashboard e2e (9), targeted keyboard/reduced-motion e2e (4), and full serial public e2e
  (67 passed, 3 skipped).
  Browser checks used simulated input in headless Chromium; no physical-device testing was performed.

## 2026-12-05 — B.6: Stack by depth

- Replaced the hover-dependent brick wall with three responsive tiers. Every tool keeps its usage beside its name,
  visible without hover; the old stack layout helper and wall-specific motion/styles were removed.
- Added optional `daily`, `shipped`, or `familiar` depth to the shared content schema and dashboard technology form.
  Legacy items normalize to `shipped`. Production depths remain unset until owner review in O.4; no proficiency levels
  were inferred. Existing JSONB storage and shared validation need no SQL migration.
- Verified with TypeScript, 89 unit tests, build, API tests (24), dashboard e2e (9), UX check (0 axe violations,
  125.7 KB gzip, 0 long tasks), targeted desktop/phone/reduced-motion e2e, and full serial public e2e (69 passed,
  3 skipped). Browser testing used headless Chromium; no physical-device testing was performed.

## 2026-12-05 — B.7: Evidence matrix on About

- Removed the engineering matrix from home and kept it on `/about`. Desktop retains the full discipline/project table;
  mobile shows only evidence-backed project links and collapses tag-only disciplines into one “Also worked on” line.
- Kept the summary label in the about page JSON and left the existing shared highlight/evidence model unchanged.
- Verified with TypeScript, 89 unit tests, build, UX check (0 axe violations, 125.8 KB gzip, 0 long tasks), focused
  engineering e2e (8/8) and full serial public e2e (71 passed, 3 skipped). Home measures 14.6 screens at desktop and
  14.1 on phone; browser checks used headless Chromium, with no physical-device testing performed.

## 2026-12-05 — E.2 checkpoint (in progress)

- Added the theme schema and token plumbing for the floating preview shadow and width, an `Open` label default, and an
  API migration that backfills those defaults without replacing owner-edited values. The floating preview interaction
  itself is not implemented yet; E.2 remains `doing`.
- Reverified RB.0: dashboard e2e passed twice consecutively (9/9 each); API tests passed 24/24, including rate-limit
  coverage. Also passed TypeScript, 89 unit tests, build, and the UX audit (0 axe violations, 126 KB gzip, 0 long tasks).
  UX initially could not reach localhost in the restricted process sandbox; it passed when rerun with local-server
  access. Browser checks used headless Chromium; no physical-device testing was performed.

## 2026-12-05 — RE.1: Case-study content model

- Projects: `tiers` (architecture tiers, top first, components that open a layer), `layers` (layer chapters) and
  `principles` (statement, where applied, evidence). Events: `challenge` and `moments`.
- Validation: tier components must reference an existing layer; layer ids are unique; principles need evidence.
- SynthGraph, ParkRabbit and Eber get layers and tiers from their existing case-study text; principles are left for the owner.
- Dashboard: "Architecture and principles" panel on projects; "The challenge" and "Moments" on events; a newly added
  list item opens so its fields are reachable.

## 2026-12-05 — RE.2: Floating preview

- Hovering a project row shows a card with the project's architecture tiers; hovering an event row shows its moments.
  The card eases after the pointer through the shared scene engine (no second loop) and is decorative (`aria-hidden`).
- Keyboard focus places the card beside the row; touch never opens it; reduced motion shows it without movement.
- Rows without tiers or moments get no card. Media joins the card in Phase D.

## 2026-12-05 — RE.4: Case study as standard parts with a contents index

- The case study now opens with a cover (what it is, role, stack, links) and the project's measured results, followed
  by the standard parts: the problem, architecture with layer chapters, decisions, principles, learnings, next project.
- A sticky contents index lists every part (layers nested under Architecture), follows the scroll and jumps on click;
  on phones it is a chip bar. Parts without content are left out.
- The case study loads as its own chunk (prefetched when idle), so the first page load got smaller (127.0 KB).
- New content labels `labels.caseStudy`; older documents are upgraded with defaults.

## 2026-12-05 — RE.5: Exploded architecture stack

- The architecture of a case study is an exploded stack of its tiers next to the layer chapters: the planes fly in,
  separate as you scroll, the tier you are reading lights up, and choosing a tier brings its chapter.
- With reduced motion the stack is a flat list, top tier first. The same block will hold an event's moments.

## 2026-12-05 — RE.3: Project title carries into the case study

- Opening a project from its row moves the row's title into the case-study header while the case study fades in.
- Reduced motion, touch and new-tab clicks open as before.

## 2026-12-05 — RE.6: Event pages

- Each event opens at `/events/<slug>` over the Field log: what it was, the challenge, its moments as a stack beside
  their chapters, the outcome and the related project, with the same contents index as case studies.
- Event titles in the Field log link to their page; Vercel and nginx serve `/events/*` from the app.

## 2026-12-05 — Label backfill for existing dashboard content

- API migration 0011 adds the new case-study and event labels to label documents already stored in the database,
  so publishing keeps working for content created before the redesign. Edited labels are kept.

## 2026-12-05 — RD.3: Images for projects, events and moments

- Dashboard: a cover image for projects and events and a photo per moment. The browser resizes the file to WebP (at
  most 1600 px wide) before upload; alt text is required.
- API: accepts WebP images (checked by their bytes), serves the build only images the published site shows, and
  refuses to delete an image that is still used. Migration 0012.
- Build: downloads and checks the images into `public/media/`. Site: images in the hover preview, the case-study and
  event covers, and the moments stack.

## 2026-12-05 — RD.4: Video compression and direct upload to R2

- Dashboard: once video storage is set up, a cover or moment can be a video. The browser trims and compresses it
  (preview clip up to 6 s at 720p, or demo video up to 2 min at 1080p, silent), shows the result size, makes a poster
  from the first frame, and uploads both straight to Cloudflare R2. The original never leaves the computer.
- API: `GET /admin/media/status` and `POST /admin/media/uploads` sign short-lived upload URLs; the API never receives
  video. Needs `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `MEDIA_PUBLIC_BASE`.
- Dashboard CSP allows uploads to R2 and posters from the media domain.

## 2026-12-05 — RD.5: Videos on the site

- Project and event videos play as silent loops in the hover preview, the case-study and event covers and moment
  chapters, only while on screen. With reduced motion or data saver the poster stays and nothing downloads.
- No download button or context menu; covers and chapters have controls so a loop can be paused.
- Moment planes show the poster without repeating its description in the plane's name.

## 2026-12-05 — Builds accept snapshots published before a release

- A deploy from the dashboard's published snapshot no longer fails when that snapshot predates newer labels or lists
  (for example the redesign's case-study, event and preview labels): after the hash check, the build fills in their
  defaults exactly as the dashboard import does; values the owner edited are kept.
- A snapshot that is actually invalid now fails the build at once with "publish again from the dashboard", instead of
  retrying for two minutes.

## 2026-12-05 — Dashboard: unsaved edits are kept; video upload fix

- Saving a project's visibility and links no longer reloads the form and silently drops unsaved edits (for example a
  just-uploaded cover image). The button is now named "Save visibility and links", and it says when other changes
  still need Save draft.
- Projects and events now ask before a dashboard link leaves unsaved changes (Site content already did); the header
  with Save draft stays visible while scrolling.
- Video compression no longer fails with "addVideoChunkRaw's fourth argument (duration)…" in browsers whose encoder
  reports no frame duration.

## 2026-12-05 — RF.0: Layout guard and screenshot sheets

- `pnpm ux:check` now also fails on layout faults at 320, 360, 390 and 1440 px, with and without reduced motion, while
  scrolling every page and every case-study and event page: text or boxes past the screen edge, text cut off by a
  clipping box or wider than its own column, and text of one block overlapping text of another. Home must fit in 8
  screens at 1440 and 9 at 390. Page length is printed for case-study pages too.
- `pnpm ux:sheets <label>` captures every page screen by screen at 1440×900 and 390×844 and writes a side-by-side
  sheet of all labels (`test-results/sheets/index.html`) for before/after reviews.

## 2026-12-05 — RF.1: One menu, one name per page

- The menu repeated under every page title (HOME · PROJECTS · …) is gone; the navbar and the footer are the menus.
- Phones (≤ 800 px), whose navbar had no page links and relied on that in-page menu, get a *Menu* button in the
  navbar that opens the same links (current page marked, 44 px rows; Escape, a tap outside or choosing a page closes
  it). Its labels live in `config/site.json`.
- The projects page is called *Projects* everywhere: navbar, page eyebrow, dashboard section list. API migration 0013
  renames the stored default "Work" (draft and published) and keeps any other wording; the live site shows it after
  the next publish.

## 2026-12-05 — RF.2: Home hero as concept B

- The first screen follows prototype B: a short statement ("I build web products end to end."; 3 lines at 1440), one
  facts line ending with the availability, *See all projects* and *Download CV* (when a CV is published) as plain
  buttons, and on the right the portrait with *Selected work* under it and three numbered rows (01–03) with outcome
  and a right-aligned result. Rows no longer carry a separate "Case study" label; the whole row opens the case study.
- Phones keep the prototype's three-column rows; below 360 px the result moves under the outcome.
- Repository copy: statement, facts line and availability shortened to the prototype's wording (the dashboard content
  is the owner's to change; see the F.8 copy list).
- API: a theme customised in the dashboard now picks up tokens added to `config/theme.json` later (new
  `hero-index` sizes), instead of rendering without them.

## 2026-12-05 — RF.3: Results as one ruled row

- The home results are no longer a boxed grid of ten: the first six results in content order (the dashboard says
  "put the strongest first") as one ruled row on desktop and a compact ruled list on phones (value, result, source).
- A project's number that its hero row already shows is left out (`skipHeroNumbers`, page JSON), so the first two
  screens never repeat a number. The count is `limit` in the page JSON.
- Repository results reordered to the prototype's order (40%, 35%, …); "100% test suite passing" is no longer shown.
- Header as in the prototype: eyebrow over a left-aligned title.

## 2026-12-05 — RF.4: Home flow and length

- Home is hero → results → experience → (events) → stack → services → contact: 6.8 screens at 1440 (was 11.8) and
  7.5 at 390 (was 14.1). The three projects appear once, as the hero rows (*See all projects* opens `/projects`); the
  full project list and the principles/education block live on `/projects` and `/about` only.
- Navbar items open their pages from home as well (the sections they pointed to are no longer on home).
- Section headers follow the prototype: eyebrow over a left-aligned, smaller title, no right-pushed heading; section
  padding is 100 px (64 on phones) instead of 11vw, which removes the near-empty screens.
- The experience panel sticks under the navbar at its own height instead of a full, mostly empty screen; the hero
  ends with its content; stack tiers show two tools per row on phones.

## 2026-12-05 — RF.5: About redo

- `/about` uses the same paper background as every page; the principles and *How I engineer* no longer touch
  (the 1440 overlap is gone; the guard checks it).
- *How I engineer* is the Evidence → A list: one ruled row per piece of written evidence (discipline, evidence,
  project link, evidence level); disciplines that are only tagged share one "Also worked on" line. The table, its
  empty marks and the blank FounderX column are gone. Repository copy: the "Each mark opens…" note is removed.
- Education is a compact two-column list (years · stage, institution, degree, facts in one line) without the sticky
  scroll track, oversized years or the progress dot (`src/educationMotion.ts` removed).
- The principle statement fits at 320 px (phone size token `principle-statement-mobile`).

## 2026-12-05 — RF.6: Projects, experience and contact pass

- Project rows follow prototype A: 40 px index column, 44 px titles, the headline result smaller than the title
  (40 px), category · year, outcome, role, at most four stack chips (`stackLimit` in the page JSON), and a plain
  "View case study" link; rows no longer overlap the section above (old home-only negative margin removed).
- Service rows use the same title size and index column as project rows.
- Contact is a normal block (no sticky 90 svh scene with empty dark space); its booking link keeps its visible text
  in the accessible name (WCAG 2.5.3), the longer label is read after it.
- Experience steps are 40 svh (was 55), and the active role is chosen at a line 35 % down the screen so a deep link
  and a year click land on the right role.

## 2026-12-05 — RF.7: Case-study and event titles on phones

- On phones a case-study or event cover title shrinks until its longest word fits the column (container units and
  the longest word's length), so SYNTHGRAPH no longer runs 8 px (390) to 17 px (320) into the gutter; words never
  break. Desktop sizes are unchanged.

## 2026-12-05 — RF.8: Copy re-check

- Repository copy follows the prototypes and the audit's copy table: project outcomes in the prototype wording,
  ParkRabbit's headline result is 35% (as in both prototypes), the projects page intro drops the third "shipped".
- `docs/redesign/COPY_CHANGES.md` lists every copy change of Phase F for the owner to enter in the dashboard, since
  the live site reads the dashboard's content.

## 2026-12-05 — RF.9: Video on the live site

- Cause found: the live site's published snapshot (14:45 UTC) contains no video at all; it was published before the
  dashboard fixes of PR #20 that kept uploads from being lost. The owner needs to upload, save and publish again.
- Fixed: the dashboard's Content-Security-Policy blocked videos from the media domain (`media-src 'self' blob:`), so
  *Preview drafts* never played an uploaded clip. Now `media-src 'self' blob: https:` (Vercel and nginx).
- Tests: a unit test on both CSPs; an e2e test that a project's video plays in the row preview and on the
  case-study cover. Findings in `docs/redesign/MEDIA.md` §6.

## 2026-12-05 — RF.12: Phase F wrap-up

- Full suite green on the branch; dashboard e2e follows the new home (featured projects in the hero, results as
  the second section). Before/after screenshot sheets of every page were produced with `pnpm ux:sheets`.
- Waiting on access: F.10 (Cloudflare analytics permissions) and F.11 (test bucket variables).

## 2026-12-05 — Original look restored

- At the owner's request the public website looks as it did before the redesign (`35535e2`): editorial hero, sticky
  project rows with drawings, year timeline, stack wall, evidence matrix, principles, education, services, contact.
  The dashboard, video upload, case-study and event pages and the API stay as they are.
- Accessibility kept: inactive text no longer fades below readable contrast; narrow-phone overflows fixed.
- Builds no longer use page layouts or site settings frozen in an older published snapshot: only what the owner
  customised in the dashboard comes from the snapshot (the API now records it), the rest is the release's config.
- API migration 0014 puts the navbar's "Work" back (0013 had renamed it).

## 2026-12-05 — D0.1: Dashboard explains a stale tab instead of "Failed to fetch dynamically imported module"

- A dashboard tab opened before a deploy asks for code from the previous build, which is gone (the video uploader
  failed this way). It now says "The dashboard was updated after you opened this page…" with a *Reload dashboard*
  button. The current live video chunk loads fine.

## 2026-12-05 — D0.2: Delete that explains itself

- Deleting a project or an event asks in the page (no browser prompt): what happens, that it cannot be undone, and for
  a shown project a *Hide instead* button that keeps everything.
- The API refuses to delete a project that results still point at (that would make every later publish fail) and
  names the results and where to remove them.

## 2026-12-05 — D3.1/D3.2: Tabbed project editor without raw JSON

- The project editor follows the case-study page in tabs: Essentials · Story · Architecture · Decisions · Learnings ·
  Links & settings (keyboard: arrow keys, Home, End). Fields say where they show on the site; fields the current site
  does not show are grouped under "Not shown on the current site".
- Results, decisions, diagrams and visuals, and links are structured fields (a type picker for each visual and each
  decision result) instead of JSON boxes; the full JSON stays under Links & settings → Advanced.
- Every repository case study fits the new fields (unit test), and saving from two tabs round-trips through the API.

## 2026-12-05 — D3.3: Project completeness and preview

- Each project tab shows how much of what the site displays is filled in (e.g. "Story 4/4"), and names the empty parts
  that are left off the site.
- *Preview this project* opens the draft preview straight on the project's case study (hidden projects say how to make
  them previewable; unsaved edits are pointed out).

## 2026-12-05 — D5.1–D5.3: Site content grouped like the website

- Site content is listed by where it appears: Home hero · Projects and case studies · Experience · Stack · Engineering
  principles · Education · Services · Contact · Footer · Across the site, each with a "Shown on" line. The About
  section, which the current site does not show, is listed last under "Not shown on the current site".
- No JSON boxes left in Site content: the default project drawing, the implementation panel and the chapter labels are
  fields. Case-study labels the current site does not use are folded under "Not shown on the current site". "Edit as
  JSON" stays under Advanced.
- Projects get a *Row drawing* field (it was only reachable as JSON) and it counts toward Essentials.

## 2026-12-05 — D4.1: Events editor in tabs

- Events are edited in tabs like projects: Essentials · Story · Moments · Links & related project, each counting what
  the site shows and naming the empty parts. A tab with an invalid field says "needs attention".
- Every event field says where it shows (field-log row, event page, hover preview, About).
- *Preview this event* opens the draft preview on the event page. Delete sits under Links & related project.

## 2026-12-05 — D1.1–D1.4: AI drafts over MCP

- **Agent tokens** (Account → Agent tokens): create (shown once, with the `claude mcp add` command), list with last
  use, revoke. Scopes: read content, save drafts. Stored as SHA-256 hashes (migration 0015, `api_tokens`). A token is
  not a session: it works only on the MCP endpoint and cannot publish, delete, upload, change settings or tokens.
- **MCP endpoint** `POST /api/mcp` (Streamable HTTP, JSON responses): `get_content_guide`, `list_projects`,
  `get_project`, `save_project_draft`, `list_events`, `get_event`, `save_event_draft`, `get_site_section`,
  `save_site_section_draft`, and the `draft_case_study` prompt. Saves go through the dashboard's validation and
  optimistic versioning; refusals name the field path. Requests from another site's page are refused.
- **Honesty:** every save names its sources (files, commits, https links), kept in `draft_notes` beside the draft and
  cleared on publish or discard, never published. An agent cannot add `evidence: "verified"`. Revisions name the
  agent (`actor_label`). New projects from an agent start hidden.
- Guide for the owner: `docs/dashboard/AGENT_DRAFTS.md`.

## 2026-12-05 — D2.1/D2.2: Review an agent's draft

- Projects, Events and Site content lists mark items an agent drafted: "Draft by agent “name” · 2 h ago · review
  before publishing".
- Opening such an item shows a review panel: the agent's summary and sources, then each changed part with what the
  site has now beside the draft (changed lines struck through / underlined). Per part: *Keep*, *Edit* (jumps to its
  tab), *Discard this part* (back to the published version as an unsaved change). *Done reviewing* clears the agent's
  note; the draft stays until publish or discard.

### Fixed

- Hiding a project that results point at (the D0.2 *Hide instead* path) made every later publish fail ("unknown
  project"). Results of a hidden project are now left off the site (they had nowhere to show) and come back when it is
  shown again; Site content → Results stays saveable, and a result naming a project that does not exist is still
  refused with its path.
- Project rows with an extra badge no longer wrap the "Shown on site" toggle onto a second line.

## 2026-12-05 — D6.1: Never lose typing

- Unsaved edits in a project, event or site section are kept in this browser while you type. After a reload, a crash
  or a closed tab, the editor offers them back (*Restore my edits* / *Discard them*), and says when the draft was saved
  again in the meantime. Saving or discarding the draft clears the copy. Without browser storage the editors work as
  before.

### Fixed

- The sign-in status checks that run on every dashboard load shared the 20-per-minute sign-in attempt limit, so quick
  reloads could leave the *Sign in* button disabled. They now use the app-wide limit; sign-in attempts keep theirs.

## 2026-12-05 — D6.2: Phone use, plain errors, accessibility

- New dashboard e2e sweep: every project and event tab, the Projects/Events/Site content lists, three section
  editors, Account and Publish, at 1440 and 390 px. axe (WCAG 2.0/2.1 A and AA): 0 violations; no sideways scrolling
  at 390 px.
- List buttons are named "Move up: Frontend" / "Remove: Frontend" instead of "Move Frontend up", so the visible words
  are part of the name (WCAG 2.5.3).
- "ThrottlerException: Too Many Requests" now reads "Too many requests in a short time. Wait a minute, then try
  again; nothing was lost."
- `RATE_LIMIT_PER_MINUTE` (local origins only; production stays 120 per route) lets the dashboard browser tests run
  a whole editing session in a minute; the sign-in limits are unchanged.

## 2026-12-05 — D6.3: Dashboard workflow finished

- Full run on the branch: tsc, unit 108, build, API 37, dashboard e2e 18, public e2e 84, `pnpm ux:check` (129.7 KB
  JS of 130, layout guard and axe clean). The public site is unchanged by this work.
- Real Claude Code 2.1 connected to a local API with an agent token (`claude mcp add … --header`, `claude mcp list`:
  Connected). The draft → review → publish path is covered end to end by the dashboard e2e test with MCP calls; no
  model-driven draft was run here.

## 2026-12-06 — API image includes the dashboard's form specs

### Fixed

- The Render deploy after the dashboard-workflow merge failed: `apps/api/Dockerfile` did not copy `admin/forms/`,
  which the agent guide (`apps/api/src/agent/guide.ts`) imports, so `tsc` stopped with "Cannot find module". The
  image now copies it. Checked by building from only the files the Dockerfile copies.

## 2026-12-06 — M0.1: Events open from home

- The home field log's event titles now open the event page (the action existed only on /events).

## 2026-12-06 — M0.2: Ambient video

- Case-study and event cover videos (and event moment clips) no longer show browser controls. They play muted and looped while on screen, with one round 44 px pause/play button (`aria-pressed`, label from `config/site.json` `videoPause`). A visitor's pause sticks when scrolling back. Under reduced motion or Save-Data the poster stays and no button shows. `Media` keeps its `controls` option. e2e: `e2e/video.spec.ts` (no controls; mouse and keyboard toggle; reduced motion).

## 2026-12-06 — M0.3: Tablet overflow in the stack wall

- The stack wall clips its tiles while they assemble (`overflow: clip` on `.stack-field`), so the page no longer scrolls 2 px sideways at 768 px. `pnpm ux:check` now also measures 768 px.

## 2026-12-06 — M0.4: Cursor readable on dark surfaces

- The cursor dot uses the light colour with `mix-blend-mode: difference`, so it shows dark on paper and light on dark surfaces (capability pop-up, contact). Checked with screenshots at 1440 px in headless Chromium.

## 2026-12-06 — M0.5: Phone glitches from the audit

- Phone project rows: the small drawings no longer show their tiny labels, which overlapped and were cut off. The capability arrow has a 12 px gap from its title. Education's progress marker now sits between the two chapters instead of in a stray third column on desktop.

## 2026-12-06 — M1.1: Type scale tokens + migration

- Type scale from B00: `config/theme.json` `text` now holds display, display-phone, title, heading, subhead, lead, body, small (14), action (12) and label (11), and every rule uses them, each with one tracking and weight. The page audit finds 14 size/weight/tracking combinations (was 60) and no text under 11 px (about 300 elements before). New tracking token `none`. A published theme keeps its own values for old token names, which the stylesheet no longer uses.

## 2026-12-06 — M1.2: Spacing scale + section rhythm

- Spacing from B00: sections use 128 px padding on desktop and 72 px on phones, gutters 61 / 20 px (new tokens `section-wide`, `section-narrow`, `gutter-wide`, `gutter-narrow`, `96`, `128`). Margins, paddings and gaps snap to the 8 px scale (4 px steps below 12). The empty band under the last project and around Education is gone.

## 2026-12-06 — M1.3: Motion tokens

- Motion tokens from B00: durations `stagger` 60 ms, `micro` 120, `quick` 220, `base` 360, `reveal` 700 and eases `out` / `in-out` replace the 23 old duration tokens. Staggered reveals are multiples of the stagger step. No raw durations or cubic-beziers remain outside `config/theme.json`; reduced motion still zeroes them.

## 2026-12-06 — M1.4: Engine: multi-stop keyframes

- Scroll layers accept any number of keyframe stops (`"0:40, .2:0, .6:0, 1:-60"`) next to the three-value form, which samples exactly as before (`src/engine/keyframes.ts`, `tests/keyframes.test.mjs`). `m.layer()` also takes `blur`.

## 2026-12-06 — M1.5: Engine: pinned scrubbed scenes

- New `pinned_scene` primitive: a tall track with a sticky stage. While it is held, `--scene-progress` runs 0 → 1 and its layers follow scroll 1:1 with no lag. Scrolling stays native. The pin is removed under reduced motion, on screens under 560 px tall, and on phones when `pinOnPhone` is false. e2e: `e2e/pinned-scene.spec.ts`.

## 2026-12-06 — M1.6: Engine: depth on phones

- Layers can keep their depth on phones with `phone` in `m.layer()` (`data-phone`). The hero portrait and grid, project drawings and contact grid keep 60 % of their travel; every other layer keeps today's attenuation.

## 2026-12-06 — M1.10: Load scene code on demand

- Initial JS 130.0 → 124.5 KB gzip: the scroll-scene engine and the views of eight home sections (events, engineering, experience, principles, education, contact, results, stack) load on demand. Their props schemas stay in the main bundle, so pages are still validated before they render. A first visit to a section link (`/#experience`) lands on it once the views have rendered; `/#contact` did not scroll at all before. `pnpm ux:check` now runs axe once on-demand views have settled.

## 2026-12-06 — M1.7: Reveal, count-up and odometer primitives

- Masked reveal: headings, labels and notes rise from a clip at full contrast instead of fading from pale grey. Section-header and contact text no longer fade with scroll; that fade also failed colour contrast off-screen.\n- `CountUp` (headline results on home and case studies) counts once when seen, keeps prefixes and suffixes (230+, €1.2M, 12,000), and is read as the final text. Reduced motion shows the final value at once.\n- `Odometer` digits roll with their scene's progress, ready for the experience and education scenes.

## 2026-12-06 — M1.8: Preview card

- Preview card (B00, B10): 480 px with a 16:9 image or film, one line and a key fact. It follows the pointer with a 120 ms lag, flips left at the screen edge, and sits below or above the row so it never covers it. Keyboard focus shows it under the row; Escape or blur hides it; touch opens the row directly. The event card no longer lists moments, which made it too tall; they stay on the event page.

## 2026-12-06 — M1.9: Browser/device frame

- `Frame` primitive: a browser frame (bar with three dots, 14 px corners, card shadow) around images and films. With `depth`, the frame itself carries the parallax (1.15× travel, scale 1.06 → 1).

## 2026-12-06 — M1.11: Navigation

- Navigation (B01): once scrolled, the section in view is named next to the wordmark and the 2 px progress line sits under the bar. On phones a 44 px MENU button opens the links (contact included); it works by keyboard and Escape closes it. The label is `menuLabel` in `config/site.json`; without it phones keep today's bar.

## 2026-12-06 — M2.1: Hero

- Home hero (B01): pinned for 180 svh. The statement's lines rise one by one; then the portrait separates from its plates while the grid drifts back; then the hero settles to 0.92 and darkens slightly as Products rises over it as a sheet with rounded top corners. Phones keep the stacked hero without the pin (it is taller than one screen there). Under reduced motion there is no pin and no overlap.

## 2026-12-06 — M2.2: Products, one scene per project

- Products on home (B02A): one pinned scene per project. The giant title slides in from the right, the framed cover film rises and settles, then the outcome, stack chips, counting key number and case-study link are unmasked, and the frame shrinks toward the corner as the next project follows. On phones each project is a card with its film on top. A project without media shows its drawing in the frame. The Projects page keeps its row list.

## 2026-12-06 — M2.3: Experience

- Experience (B04): pinned for 60 svh per role. The year rolls like an odometer as the role changes, the role list fills, and the role card slides in from the right with its metrics as stat chips. The next role waits behind it. On phones and under reduced motion every role is a card with its year sticking to the top. "Read full story" opens the same overlay as before.

## 2026-12-06 — M2.4: Field log

- Field log (B05): every event is a card that opens its event page; the project and outside links inside it keep their own targets. Hovering or focusing a card eases its photo in and slides the moments up over it. An event without a photo or moments is a text card. On phones the first moment sits under the photo.\n- The preview card now appears on the Projects page rows (cover, outcome, key number), as on B10.

## 2026-12-06 — M2.5: Engineering stack

- Engineering stack (B06): filter chips keep one category in front while the rest drop to 30 % and step back; each category assembles at its own depth; hovering, focusing or tapping a tile fills the "used in" card beside the wall with the projects behind it, each linking to its case study. On phones the chips scroll sideways and the card sits under the wall.\n- The Projects page's row list loads on demand (initial JS 123.8 KB).

## 2026-12-06 — M2.6: How I engineer

- How I engineer (B07A): a list of disciplines and an evidence panel replace the matrix. Each evidence card shows the project's poster, the claim, its evidence level and opens the case study; projects only tagged with a discipline say evidence is to come. Pinned on larger screens, where scrolling also steps through the disciplines; on phones the disciplines are a row of chips.

## 2026-12-06 — M2.7: Principles + education

- Principles (B08): pinned on larger screens, where scrolling steps through the four lenses (clicks and arrow keys work as before); the statement rises from a mask and the facets slide in as small cards. On phones the lenses are a row of chips.\n- Education (B08): pinned briefly; the second chapter's start year rolls up from the first's as you scroll, and the two chapters cross at different depths.

## 2026-12-06 — M2.8: Capabilities

- Capabilities (B09): each row's title rises from a mask. Hovering a row, or reaching it with Tab, opens it beneath with its one line and "Discuss a project"; the arrow turns. A click or Enter still opens the capability pop-up.

## 2026-12-06 — M2.9: Contact finale

- Contact finale (B09): the background darkens as the section arrives; the headline rises word by word and settles into place; the grid drifts slower behind it; the email and booking buttons lean toward a mouse pointer by at most 8 px (never on touch).

## 2026-12-06 — M3.1: Case study

- Case study (B03): the cover film sits in a browser frame with depth and the title rises in. Each technical decision shows its title and decision, with the reasoning and alternatives behind a toggle. The next project's title grows in at the end. On phones each layer's name sticks above its chapters.

## 2026-12-06 — M3.2: Event page

- Event page (B05): the cover film sits in a browser frame with depth and the title rises in; role and organiser sit in one row; the moments timeline draws its line as you scroll; a numeric outcome counts up; the next event's title grows in. A sparse event still reads as a complete page.

## 2026-12-06 — M3.3: Pop-ups

- Pop-ups (experience story, capability): the title rises from a mask and the parts follow; highlights with a figure are stat chips and technologies are chips. Titles fit on narrow phones.

## 2026-12-06 — M3.4: Projects and Events pages, other subpages

- Projects page (B10): a single project shows as a dark full-width feature card with its film, its counting result and a case-study button; several projects keep the rows with the preview card. The Events page does the same with its cards.

## 2026-12-06 — M3.5: Page transitions

- Page transitions (B10): the title travels from the list into the page header in 450 ms; under reduced motion and on touch the page simply opens.

## 2026-12-06 — M4.1: Reduced-motion pass

- Reduced motion: every page checked static and complete. Fixed the hero turning black under reduced motion.

## 2026-12-06 — M4.2: Phone pass

- Phone pass: every page at 320 and 390 px without sideways scrolling; no pinned scenes on short screens; everything that reacts to hover also works with a tap or keyboard focus.

## 2026-12-06 — M4.3: Performance pass

- Performance (headless Chromium): largest paint under 0.5 s, layout shift at most 0.035, interaction at most 128 ms, scrolling at 60 fps median, 124 KB of initial script. Sections that load on demand no longer push content down while they load.\n- The mouse wheel over an open case study's top bar no longer scrolls the page behind it.

## 2026-12-06 — M4.4: Accessibility pass

- Accessibility: no axe findings on any page; a keyboard pass through every page finds each focused element on screen with a visible focus style. The principles panel now shows its keyboard focus.

## 2026-12-06 — M4.5: Handover

- Handover notes in `docs/makeover/HANDOVER.md`: what changed by section, numbers before and after, three things to know before going live, content to fill in the dashboard, what to try on a real phone.

## 2026-12-06 — Locked baseline

- The owner accepted the site and locked it as the baseline: tag `baseline-2026-12-06` on `edbfdf1` (PR #25).
- `BASELINE.md`: the additive-only rule, what is covered, how to restore and how to move the baseline.
- `scripts/baseline.mjs` and `baseline/2026-12-06.json`: an inventory of block types, routes, pages, tokens, content
  fields, API endpoints, migrations (hashed), dashboard screens and tests.
- `tests/baseline-lock.test.mjs` (in `pnpm test` and CI): fails when anything in the inventory is removed or an
  existing migration is edited. Checked by removing a block type, which made it fail.
- `AGENTS.md` and `STABILITY_CONTRACT.md` point to the lock.

## 2026-12-07 — Motion pass (additive on baseline 2026-12-06)

- Section notes and page intros fill from grey to ink, line by line, as they scroll through (`.scroll-fill`, driven by
  the scene's `--scene-progress`; full ink without motion, under reduced motion and in forced colours).
- Capability titles drift sideways at alternating depths (±40 px, half on phones); rows clip sideways.
- Field-log photos and case-study screenshots settle from a slight zoom inside their frames. The scroll-scale rule in
  `tests/stack-depth.test.mjs` lists them as media exceptions; text still never scales with scroll.
- Page titles on /projects, /about, /experience and /contact get the same gentle depth as the home section headings.
- Nothing removed. Checks: tsc, 130 unit, 127 e2e, `pnpm ux:check` (no layout, axe or long-task findings; JS 124.3 KB).

## 2026-12-07 — Motion hill climb, round 1 (timing and easing)

- Method in `docs/motion/HILL_CLIMB.md`: one change per candidate, automatic checks first, owner picks from
  side-by-side films, winners go into `config/theme.json`.
- `?variant=<id>` applies a candidate from `config/motion-variants.json` (validated by `src/schema/motionVariants.ts`:
  existing motion tokens only, theme grammar only). Loaded on demand; normal visits download nothing extra.
- `UX_CHECK_VARIANT=<id> pnpm ux:check` runs every check with a candidate; `scripts/motion-clips.mjs` renders the
  side-by-side films.
- Round 1 candidates B to E all passed; no theme value changed yet, waiting for the owner's picks.

## 2026-12-07 — UI/UX pass: unified tokens, Pass 1 · navbar

- Tokens (owner spec): one ease-out `cubic-bezier(0.22, 1, 0.36, 1)`; micro 150, quick 180, reveal 500 ms; sharp
  corners on frames, the hero sheet and the portrait (radius 0). Pinned value updated in `tests/stack-bricks.test.mjs`.
- Navbar: CONTACT is a hairline-boxed button on desktop.
- Checks: tsc, 132 unit, 127 e2e.

## 2026-12-07 — UI/UX hill climb: Pass 1 and Pass 2 (public site only)

Scores and changes per section in `docs/motion/HILL_CLIMB.md`. Nothing removed; new props are optional.
- Hero: availability line, "See the work" and "Book a conversation"; short laptops fit (title token `text.title-short`),
  and the portrait's location label no longer runs under the navbar (baseline bug).
- Products: one code link beside "View case study". Experience: readable next-role strip; one period per phone card.
- Stack: tiles settle on entry and stay readable. How I engineer: linked "Practised in" projects instead of
  "evidence to come" (`taggedLabel`); no empty band. About: principles stage under the navbar.
- Capabilities: subtler drift; one line per row on desktop. Contact: LinkedIn/GitHub as 44 px buttons.
- /projects: summary and case-study action always visible; shorter gaps. Case study: proof links as buttons; the
  headline result showed at 14 px (selector bug), now heading size. Navbar: boxed CONTACT; dark over dark sections.
- Checks: tsc, 132 unit, 127 e2e, `pnpm ux:check` clean (45 layouts, axe, reduced motion, no long tasks; JS 125.4 KB).

## 2026-12-07 — Walkthrough video (projects and events)

- Optional `demo` video beside `media` (`DemoVideoSchema`); dashboard **Walkthrough video** field (2-min preset, optional
  captions); "Watch the walkthrough" player on the case study and event page (poster first, loads on press, native
  controls, focus, no autoplay or loop, optional captions). Previews, covers, lists and home scenes unchanged.
- Compression fix: pauses in a background tab, reports the recorded length, refuses short recordings (the
  3-second upload).
- AI draft guide names the field. Docs: `docs/redesign/MEDIA.md` §7. Tests: `tests/walkthrough.test.mjs`,
  `e2e/walkthrough.spec.ts`.

## 2026-12-07 — Fix: project walkthrough video was not saved

- The project editor maps metadata to a form and back field by field; `demo` was missing from that mapping, so an
  uploaded walkthrough was dropped on save (the video reached storage, the draft never named it). `admin/ProjectEditor.tsx`
  now keeps it; regression test in `tests/walkthrough.test.mjs`. Events were not affected.

## 2026-12-07 — Walkthrough as the cover's visual

- With a walkthrough, the case study and event cover drop the looping preview (it stays on home scenes, rows and hover
  previews) and the walkthrough follows the cover text as its visual, with one labelled action: "Watch the
  walkthrough · 1:40". The length is recorded at upload (optional `seconds` on `DemoVideoSchema`; earlier uploads show
  the label without it). Covers without a walkthrough are unchanged.
- The overlay's delayed initial focus no longer pulls focus away from something the visitor already focused inside it.
- Fixture walkthroughs moved to facility-importer and platform-meetup-talk so the cover-video tests keep their subjects.
- Checks: tsc, 138 unit, 131 e2e, `pnpm ux:check` clean (JS 125.6 KB).

## 2026-12-16 — Engineering stack as a 3D tactile matrix (owner's prototype, real data)

- `stack_wall` gains `variant: "matrix"` (`src/blocks/StackMatrixView.tsx`, on demand, 2.9 KB gzip): keycap tiles on a
  plane that turns with the pointer and shears with scroll (shared scene engine; new unitless `--pointer-u-x/-y`);
  tools used in two or more places sit raised as the "core"; hover/focus lifts a tile, presses its neighbours, raises
  the tools used alongside it and draws schematic traces; the inspector names where it was used, linked to the case
  study; filter chips lift a layer; a wave when the section arrives; phones get a compact sheet with Details. Home and
  About use it; the wall stays available. Reduced motion: flat plane, no wave, still pulse.
- Built from the content, not the prototype's sample data (which named products that do not exist): 33 tools, real
  places, "used alongside" = shared projects or jobs.
- Content: optional `note` on each place a tool was used (`technologies[].items[].usedIn[].note`), edited under Site
  content → Stack ("How it was used there"); the inspector shows it, else the project's summary. Notes survive changes
  to the selected places.
- Tokens: `font.mono` (JetBrains Mono, self-hosted, OFL), `color.accent`, `color.tile*`, `radius.tile`, `ease.spring`.
- Tests: `tests/stack-matrix.test.mjs`, `e2e/stack.spec.ts` (rewritten for the matrix), dashboard note round trip; the
  stale dashboard preview test now reads the scene titles, so the suite runs past it again (18/18).

## 2026-12-16 — Polish pass: hero headline at display scale, motion on phones (polishTaskList.md)

The owner compared screen recordings of the live site on desktop and on an Android phone: the phone felt static, and
the hero headline was too small and light next to the project names and the closing "Let's build" title.

- **Hero headline** (`src/blocks/Hero.tsx`, `src/index.css`): display size, semibold, line height .90, display
  tracking. On wide screens it is fitted to the room beside the portrait (the longest authored line, `--hero-chars`)
  and to the screen height: 107 px at 1920, 75 px at 1440, 65 px at 1280 (was 84 px over six wrapped lines at 1920 and
  1440). Tablets keep a 56 px floor; phones use the phone display size fitted to about 13 characters a line (50 px at
  412). Lines wrap balanced, so no word is left alone on a line. Portrait column 22vw (still 400 px on large screens).
- **Motion on phones** (`src/useParallaxEngine.ts`): scroll layers keep 72 % of their travel under 600 px (was 26 %)
  and 85 % under 1100 px (was 66 %). The hero portrait keeps all of it, so it travels further than its plates.
- **Entrances on phones**: the engine also writes `--scene-enter` per scene (0 when its top is at the bottom of the
  screen, 1 near the top). Phones use it for what desktop plays inside pins: project covers rise and settle, titles
  slide in, copy unmasks; experience cards rise in. No fades (text keeps full contrast); no new animation loop.
- **Phones**: experience results in two columns (the fourth no longer sits alone with a one-word-a-line label);
  sideways chip rows fade at the trailing edge; a short press on tappable things (touch screens only).
- **Tablets**: the four principle facets take two rows at 801–1100 px (the fourth was cut off at 834 px).
- **Years** use tabular figures, so the rolling year no longer shows "201 9".
- Reduced motion: every phone transform stays `none`.
- Test: `e2e/phone-depth.spec.ts` now asserts the new phone share (portrait > 90 %, plates > 50 % and below the
  portrait) instead of the old attenuation.

- Stack matrix: a tile that slides under a resting pointer (the plane turns with scroll) regains hover on the next
  pointer move. `e2e/stack.spec.ts` waits for the plane to come to rest before aiming at a tile; the hover test failed
  about 1 run in 5 on main before this, and the stronger phone motion made the tap test race too.

Checks: tsc; unit 140; e2e 133 (two full runs, stack suite 6× in a row); ux:check clean (JS 126.1 KB of 130); responsiveness sweep over 7 routes × 10 widths
(320–2560 px) with no overflow after the tablet fix. Headless Chromium only, not a physical phone. API and dashboard
are unchanged, so `test:api` and `test:e2e:dashboard` were not run.

## 2026-12-17 — Case study entrances on phones (polishTaskList.md T10)

- `src/blocks/CaseStudyView.tsx`: part titles, prose, constraints, architecture chapters, decisions, principles,
  learnings and headline results are scenes (`cs-enter`). On phones (≤ 760 px) part titles wipe in from the left as they
  rise and every other block rises into place as it scrolls into the case-study overlay, on `--scene-enter` measured
  against the overlay's own scroll. No fades; reduced motion and desktop are unchanged.
- `src/useParallaxEngine.ts`: a scene too close to the end of its scroll area to finish its entrance is rescaled, so it
  comes to rest exactly at the end of the scroll instead of staying a few pixels low.

Checks: listed in the PR. Headless Chromium only, not a physical phone.

## 2026-12-17 — Dashboard video upload test fixed in CI

The `api` CI job had failed on every commit since 2026-12-07 on one dashboard test, "a video is compressed in this
browser and uploaded straight to storage", and, because the dashboard tests run in order, the 10 after it never ran.

- Cause: the test before it ("a dashboard opened before a deploy…") blocks the video code file to fake a deploy, then
  removes the block without reloading. Chrome keeps a failed module load for the page's lifetime, and the next test
  opened the same address (only the `#` part), which does not reload, so its upload showed "The dashboard was updated
  after you opened this page" until it timed out. The browser build in the development container does not keep the
  failure, which is why it passed locally; the stock Chrome for Testing that CI downloads reproduced it every time.
- The dashboard was right: in real use the owner clicks "Reload dashboard". The fix is in `e2e-dashboard/dashboard.spec.ts`:
  - the deploy test now clicks "Reload dashboard" and checks the same upload then reaches the video code (it refuses
    the fake file as not a video), so the way out is tested too;
  - the video test waits on the status line, so a failure reports the message the owner would see instead of a bare
    timeout, and has a 60 s budget (it records a 2 s clip in real time before compressing it).

Checks: dashboard tests 18/18, twice on the development container's browser and twice on the stock binary CI uses;
unit 140. Site code is unchanged.

## 2026-12-17 — Hero headline at full width on laptops and desktops (polishTaskList.md T11)

The owner asked for the hero headline to match the closing title's size on laptops. At 1440 px the closing title is
130 px, and the hero's longest line ("Scalable, reliable web") would be wider than the screen at that size, so the owner
was shown two mock-ups and chose A: the headline across the full width over its three authored lines (B, the exact
size, needed six lines and pushed the summary and buttons below the first screen).

- `src/index.css`, ≥ 1101 px: the headline is fitted to the full content width (and 15 % of the screen height): 93 px at
  1280, 100 at 1366, 106 at 1440, 114 at 1536, 125 at 1680, the closing title's 136 px from about 1680 up (was 65–107).
  The portrait moves down to the right of the summary and buttons, sized by screen width and height so it stays
  below the headline; its name card sits to its left; the scroll cue moves to the left. Shorter screens (≤ 860 px
  tall) start the headline higher and use a smaller portrait. Phones and tablets are unchanged.
- Checked at nine sizes from 1101 × 700 to 2560 × 1440: no overlap between the headline, portrait, name card, summary
  and buttons, everything on the first screen, and at least 22 px between the photo and the last line while it drifts
  during the scroll.

Checks: tsc; unit 140; e2e 133; ux:check clean (JS 126.1 KB). Headless Chromium only.

## 2026-12-23 — Cinematic parallax

- Owner request, after reviewing the cinematic prototype: the pinned scenes become camera moves on desktop. Hero camera
  push (headline lines fly apart, portrait pushes in to 2.8×, outline role word behind; pin 260 svh), Products
  zoom-through (frame from 1.45×, title sweep, outline project numbers behind), Experience depth planes (outline year
  far behind), Contact pull-back (headline from 2.2×, grid from 2×). See MOTION_SYSTEM.md "Cinematic pass".
- Driven by the scene engine's `--scene-progress`; only where pins are live (≥801 px, hero ≥1100 px, ≥560 px tall,
  motion allowed). Phones and reduced motion unchanged. Native scrolling unchanged.

## 2026-12-23 — Smoother scrolling and deeper parallax

The owner asked for scrolling to feel smooth instead of jittery and flickery, and for much more parallax. Details,
measurements and every new value are in `MOTION_SYSTEM.md`, "Scroll smoothness and depth pass".

### Fixed

- Scroll stutter. The engine wrote the page-progress variable on `<html>`, which restyled the whole document (about
  1,250 elements) on every scroll frame. It is now written on the progress line. In a 4× CPU-slowed wheel benchmark,
  style work fell from 8.6 s to 0.95 s and frames over 50 ms from about 80 to 0–3.
- Every scroll layer carried `filter: blur(0px)`; only layers that animate blur keep a filter now.
- The stack matrix's endless trace pulse paused off screen (the engine marks far-off scenes `data-offscreen`).
- The matrix plane's transform transition, restarted on every scroll frame, made it trail the page; removed.
- The scroll position for Back/Forward is saved when scrolling pauses (and before clicks and on leaving the page),
  not with `history.replaceState` on every frame, which Safari limits to about 100 calls in 10 s.

### Changed

- More depth through the same engine and layers: the hero copy peels away in layers as the hero leaves; section and
  page headers move on three planes; project scenes keep moving through their hold (title drift, rising cover, the film
  moving inside its frame, staggered copy rows); a deeper matrix tilt on wide screens; window parallax in case-study and
  event cover frames; stronger travel in services, project list rows and the contact finale.

### Preserved

- Native scrolling (no smooth-scroll library, no scroll hijacking), one animation loop, transform ownership, the 60 px
  structural ceiling with no scale or rotate on content, and reduced motion (nothing in view moves).

Checks: tsc; unit 139/140 (the one failure is the known CRLF checkout of migration 0001, unrelated); e2e 131–132 of
133 across two runs; the failures were `project-routes` "a direct link … first home source" (flaky under parallel
load: it fails 6/18 on the unchanged code too) and once `engineering` "picking a discipline", which passed on rerun;
ux:check clean. Headless Chromium only; physical wheel, trackpad and phones not verified.

## 2026-12-23 — Cinematic scenes as in the prototype

### Added

- Blocks `case_zoom`, `stack_flythrough`, `about_wipe` (`src/blocks/CinematicScenes.tsx`, one lazy view chunk), used
  on the home page from JSON; `project_scenes` variant `dolly`, `experience_timeline` variant `planes`; hero props
  `ghostWord` and `irisTitle`. Nothing removed: the old variants stay the default.
- MOTION_SYSTEM.md "Cinematic scenes, as in the prototype" describes the seven scenes.

### Changed

- Home page: hero push into a dark iris, dark horizontal dolly through the projects, case-study zoom-through,
  experience depth planes, stack fly-through, about split wipe, contact pull-back, all driven by `--scene-progress`.
- The router dispatches a cancelable `reveal` event on the link it returns to; the dolly answers it by scrolling to the
  panel's position (otherwise the link's container is scrolled into view as before).
- e2e: the project-scroll helpers in `project-routes` and `case-study` know the dolly; `engineering` waits for the
  on-demand views before scrolling; `content-architecture` accepts the panel markup.

### Preserved

- Native scroll, one animation loop, no inertia scroll; reduced motion, phones and short screens get still layouts;
  keyboard focus reaches every panel; tokens only.

Checks: tsc; unit 139/140 (the known CRLF checkout of migration 0001); build; ux:check clean; e2e 131–132 of 133 per
run, the failures being the known flaky `project-routes` "direct link … first home source" and `engineering` "picking a
discipline" (each passes alone). Headless Chromium only; physical wheel, trackpad and phones not verified.

## 2026-12-23 — Wheel inertia (owner approved exception)

### Added

- Wheel inertia in the shared scene engine (`src/useParallaxEngine.ts`, `inertiaStep`): mouse-wheel scrolling eases
  to its target over about 110 ms, as in the cinematic prototype. The owner asked for it; AGENTS.md rule 7 and
  STABILITY_CONTRACT.md §4 record the exception and its limits. `tests/stack-depth.test.mjs` covers the curve and the
  limits (one loop, instant writes, reduced motion, overlays, sideways and nested scrolling native, any foreign scroll
  ends the glide).
- `viewsRendered()` (`src/registry/lazy.tsx`), passed to the router.

### Fixed

- Closing a directly loaded project right after the page loaded could return to the wrong place: the page underneath
  had not rendered the projects yet, so the first link to that project was an event's. The router now looks for the
  link once the on-demand views have rendered. This was the cause of the long-standing flaky e2e test "a direct link …
  first home source" (now 20/20 on repeat).
- e2e `engineering`: waits for the scroll-picked discipline to land before clicking.

### Preserved

- Keyboard, touch, scrollbar, overlays and reduced motion scroll natively; one animation loop; tokens only.

Checks: tsc; unit 140/141 (the known CRLF checkout of migration 0001); build; ux:check clean (initial JS 126.9 KB of
130); e2e 133/133 in two of three runs, the third failing once on `engineering` "picking a discipline" (a click into
its pinned panel, no wheel involved). Glide measured in headless Chromium (one notch settles in about 450 ms, a key
press stops it); physical wheel, trackpad and phones not verified.

## 2026-12-23 — Home page sections cut (owner approved; new baseline 2026-12-23)

The owner asked for an audit of duplicate sections and approved every recommended cut: "Apply all cuts".

### Removed

- Home: the case-study zoom (`case_zoom`), which repeated the first project's panel, with a heading that described the
  animation rather than the work.
- Home: the stack fly-through (`stack_flythrough`); the stack matrix below it lists the same 33 tools under the same
  title.
- Home: "Every layer, with evidence" (`engineering_matrix`). It stays on `/about`. This is the one locked part
  removed, so the baseline moves to `baseline/2026-12-23.json` (the 2026-12-06 file stays as a record).
- FounderX is hidden (`metadata.hidden` in `portfolio.json`) until it has a summary, stack and result; it was an empty
  panel with placeholder art. Unhide it in the dashboard or the file. If the site is published from the dashboard, set
  the same flag there.

### Changed

- Home About scene: the statement is the About description, followed by "Currently deepening…" and the areas being
  explored, instead of project figures shown for the third time. `about_wipe` gains optional `note`, `itemsLabel` and
  `items`; `projects` and `productsLabel` become optional and behave as before when given.
- Tests: the engineering e2e and the matrix render test use `/about`; content tests no longer assume every project is
  shown.

### Preserved

- All block types stay registered; `/about` keeps the engineering matrix and stack; services, experience, principles
  and education unchanged.

## 2026-12-23 — Cinematic full-bleed hero (owner choice)

The owner reviewed four hero mockups built around a new photo (the atrium shot) and chose design B ("B · Cinematic").

### Added

- `hero` variant `cinematic`: the black-and-white atrium photo fills the first screen under a dark veil; the statement,
  availability and actions sit in its upper left; the summary and three sourced results (value, label, the project or
  company it came from) at the lower right. Results whose source is not shown on the site are left out.
- `public/images/hero-atrium-1500.webp` and `-900.webp` (phones), graded black and white from the owner's photo.
- Desktop motion (CSS on the shared scene progress, pin 220 svh): the photo pushes in, the statement lines rise away in
  turn, the proof sinks and fades, and the existing dark iris opens from the photo's centre onto the Products line.
  Phones and short screens: a still first screen (statement at the top, actions at the foot, the person visible between)
  with the proof below on dark; the photo keeps a small parallax drift. Reduced motion: no pin, no push, one screen.
- The fixed bar's text turns light while it is see-through over the dark hero.

### Changed

- Home's hero node uses the cinematic variant and binds `results`, `projects`, `experience` and `resume` (the CV
  action appears only when a résumé is published).
- Content: the statement is now "I build and ship / web products, / end to end." and the summary leads with what was
  shipped (both editable in the dashboard as before).
- `e2e/phone-depth.spec.ts` checks the same rule on the new hero (the photo keeps its full travel on phones, a layer
  that does not opt in keeps the phone share); `tests/schema-engine.test.mjs` accepts either hero variant as the one
  hero on home.

### Preserved

- The editorial and index heroes stay registered and unchanged; no block type, route, content field or token removed.

## 2026-12-24 — Curved work strip, folding Experience, How I engineer (owner approved; new baseline 2026-12-24)

The owner chose the curved products strip ("Replace Work with the curved strip — for products/projects only"), then
approved three mockups in `designTaskList.md` (DS1–DS3) and asked for them to be built: "So go ahead and like whatever
designs you made, mockups, implement all of those exactly as it is to the smallest pixel." DS2 merges Capabilities and
Engineering stack on home into one section, which removes those two sections from the home page (below).

### Added

- `project_scenes` variant `curve`: the products on a bent WebGL strip pinned to the scroll (`ProjectCurveView.tsx`,
  `curveStrip.ts`, `curvePosters.ts`), corner crosses on the card in focus, a caption per product, up/down buttons; no
  WebGL gives a grid of real title links. `DecodeText` (letters resolve once on entry) on the Work and Experience
  headings; none in How I engineer, at the owner's request.
- DS1, `experience_timeline` variant `fold`: one role per screen on a WebGL drum (`foldDrum.ts`, `foldScene.ts`,
  `foldCards.ts`), newest first; each card folds back over the top as the next unfolds, with the mockup's liquid trail,
  sag, crease glow and chromatic edge. Monochrome grounds in turn (photo, paper, dark), the first highlight figure in the
  accent. Rail with the role number, up/down buttons, Arrow keys, a hidden list of buttons for screen readers and a live
  region. The card opens the role's story.
- DS2, `capability_fold` (new block, registered): How I engineer, after Experience. Five capability cards on the same
  fold (dark, tile, sunken grounds): the how, the projects and roles that prove it (tiles that open the detail sheet at
  that proof), the tools and where each was used, a "Read more" chip. The detail sheet unfolds from its top edge: story,
  proofs with thumbnails and links (case study, the role's story, or how this site is built), tools; Escape, focus trap,
  focus returned. Calm list where the fold does not run.
- Content: `services[].evidence` (`how`, up to four `proofs` with `ref` to a project slug, an experience id or `site`,
  `line` and optional `image`, up to eight `tools` named as in Technologies), filled for the five capabilities;
  dashboard group "How I engineer (home)" on each capability.
- DS3: the mockups' film grain (`public/images/grain.png`, a 160 px noise tile stepped through six offsets) on the dark
  Work and Experience scenes.
- Tokens `text.sheet-title`, `text.sheet-story`, `text.caption`.
- Tests: `tests/work-curve.test.mjs` (strip, fold position and layout, engine-only frames, fallbacks, grain, evidence
  refs and tools resolve), `e2e/how-i-engineer.spec.ts`.

### Changed

- Home order: hero, Work, Experience, How I engineer, Field log, About, Contact.
- **Removed from home (owner approved, quote above):** the Engineering stack section (`stack_wall`) and the
  Capabilities section (`services_list`, `service_detail`). Both blocks stay registered and in use: the stack matrix on
  `/about`, the capability rows and their pop-up on `/contact`. New inventory `baseline/2026-12-24.json`; apart from
  those three home blocks, the difference from 2026-12-23 is additions only.
- DS3: the strip's Carousel / Grid switch is gone ("I don't want to give the user to change anything"); the carousel
  shows when WebGL works, the grid otherwise.
- The rejected Experience "stage" variant was never released and is gone; `list` stays as the compact fallback.
- The folds treat a CPU WebGL renderer (SwiftShader, llvmpipe, Microsoft Basic Render) like no WebGL and show the calm
  lists: Chrome does not flag those as a performance caveat, yet they cost about 100 ms a frame. Headless Chromium is
  one, so the automated checks see the lists; the folds were checked in the desktop app's browser (AMD GPU).
- Tests that rendered the stack or the capability rows from home now render `/about` and `/contact`; the "hidden node"
  test hides How I engineer; deep-link and navigation checks use `#engineering`.

### Fixed

- `DetailOverlay`: initial focus on Close could be lost when a busy page held the overlay's visibility transition at
  its start (the single focus call was ignored); it now retries briefly until Close has focus.

### Preserved

- Every block type, route, content field and token from 2026-12-23 except the three home placements above; reduced
  motion, short screens (under 560 px tall) and no WebGL get static lists with the same content and links; one
  animation loop (the shared scene engine); keyboard and screen-reader access to every role and capability.

### Verification

- `pnpm exec tsc --noEmit` clean; `pnpm test` 153 tests, 152 pass. The one failure, "existing database migrations are
  unchanged", happens only on this Windows checkout: it hashes the CRLF working copy, and the committed (LF) file
  matches the inventory.
- `pnpm build`, `pnpm ux:check` pass; `pnpm test:e2e` 141 passed, 25 skipped, none failed. The drum sheet test skips in headless
  Chromium (CPU WebGL).
- `pnpm test:api` and `pnpm test:e2e:dashboard` not run: both need Postgres, and Docker was not running.
- In the desktop app's browser (simulated input, 1440×900 and 390×844, fixture content): the folds rest on whole cards
  with neighbours folded, the sheet opens at the proof clicked, Escape returns focus, proof links open the case study
  and the role story. Not tested on a physical phone.

## 2026-12-24 — Readability and frame-cost fixes after the scroll review (owner approved)

The owner approved four fixes from a review of the full scroll: "drop the colour split on both fold sections, keep the
fold motion, stop drawing off-screen idle canvases, and verify/fix the footer gap, clipped heading, and date
wrapping". Content is untouched (it stays editable in the dashboard).

### Changed

- `src/blocks/foldDrum.ts`: the folds (Experience, How I engineer) no longer split colours at the crease while
  scrolling; the cards carry text. The bend, trail and crease glow stay. The Products strip keeps its split.
- `src/blocks/foldScene.ts`, `src/blocks/ProjectCurveView.tsx`: a canvas that is still and already drawn at its
  position skips the frame, so the three WebGL scenes do no GPU work while the page scrolls elsewhere (measured in the
  in-app browser: 0 draw calls off screen, drawing resumes as soon as a scene moves).
- Contact: the entrance starts once the dark band covers a third of the screen, so "Let's build something useful."
  is already landing as the band rises instead of after an empty dark screen; the end of the entrance is unchanged.
- Principles: the statement is clipped only vertically and keeps the last line's descenders (g, y) inside the clip;
  the spacing below is unchanged.
- Education: the years read as one range on one line (start, rule, end) instead of stacking; between the phone layout
  and 1200 px they use the title size so both columns fit.

## 2026-12-24 — Larger reading text (owner request)

The owner asked for the site's general text to be larger: "the entire website text size is very small. Can you
increase it a bit because it's very hard to read?", then "just a little more, maybe by one". Headings are unchanged.

### Changed

- `config/theme.json` text tokens: body 17 → 19 px, small 14 → 17 px, caption 13 → 15 px, action 12 → 14 px, label
  11 → 13 px, lead `clamp(18px,1.5vw,22px)` → `clamp(20px,1.7vw,24px)`, sheet story `clamp(17px,1.4vw,20px)` →
  `clamp(19px,1.6vw,22px)`. Token names are unchanged, so every component follows.
- `src/blocks/foldCards.ts`: the text painted on the Experience and How I engineer cards scales with the card as
  before but never drops below a readable size (labels 12–13 px, proof and tool lines 13.5–14 px, descriptions
  16–17 px); its line spacing follows the text size, and the description and proof lines hold fewer lines rather than
  run into the tools. On a short phone card a proof or the tools that do not fit above the "Read more" chip are left
  to the detail sheet, which lists them all. `paintRoleCard` takes the device pixel ratio for this (defaults to 1).
- Narrow phones (320–360 px) with the larger text: the stack tiles' label row wraps instead of pushing the page
  sideways; the capability tool names and the experience stat labels break long words ("Authentication", "processed")
  instead of running past their column.
- `scripts/layout-guard.mjs`: the overlap probe measures text where it can be seen, cut by any ancestor that clips
  (overflow hidden or clip), as the overflow probe already did. The contact pull-back's large line, drawn past the top
  of its own dark band and clipped there, was reported as overlapping the section above although nothing showed.

### Preserved

- Headings, display type, layout, colours and motion; no token, block, field or route removed. Content stays editable
  in the dashboard. The API serves `config/theme.json` unless the owner has saved a customised theme in the
  dashboard; a saved theme keeps its own sizes for these tokens (only tokens it lacks come from the defaults).

## 2026-12-24 — Crisp resting cards, readable intros, even section spacing (owner request)

The owner found the card text hard to read, a section intro that faded "grayish to black" on a dark ground, too much
white space, and "the flow is getting disrupted every time we go to a new section".

### Changed

- Folds (`src/blocks/foldScene.ts`, both fold views): when a card comes to rest it is also drawn into a plain 2D
  canvas (`.fold-rest-card`) at whole device pixels over the drum, so its text is as sharp as the page's own; the
  WebGL card, resampled as a texture, softened small text at 125 % and 150 % display scaling. The drum shows again as
  soon as the card moves (`data-fold-still` on the track).
- Section intros (`.scroll-fill`): the fill colours come from `--fill-on` / `--fill-off`; the dark Products and
  Experience sections set both light, so the filled words no longer turn ink-black on the dark ground.
- Section rhythm: a section that ends in a pinned stage (Products strip, Experience fold, How I engineer fold) drops
  its bottom padding and the gap under its header, since the full-screen stage already holds the space around its
  centred card. At 1440 × 900 the empty space after the last card fell from about 430 px to about 290 px, and from
  the intro to the first card from about 245 px to about 160 px, close to the 256 px between plain sections.

## 2026-12-24 — Sheet rise between every section (owner choice A)

The owner felt "the flow is getting disrupted every time we go to a new section" and chose option A of the
"Section transitions" mockup: every section slides up over the one before it, the move Products already made over the
hero.

### Added

- `enter: "rise"` on `section` and `contact` props (optional, JSON only); home marks Work, Experience, How I engineer,
  Field log, About and Contact.
- `src/engine/motion.ts`: `withHoldsReleased`, `pageTop`, `scrollIntoViewUnheld`. The shared scene engine finds each
  rising section and the one before it, holds that one on its last screen (sticky at viewport height − its height,
  `--hold-top`; a section shorter than the screen holds with its top at the top), dims it to half as it is covered (`--cover`) and lets the hold go half a screen after it is covered
  (`data-hold-free`), so a covered section sits back in its own place. No extra scroll length and no new loop.
- The rising section looks like the hero's sheet: hairline, rounded top corners, soft shadow; paper unless its variant
  sets a ground. Reduced motion: nothing is held.
- `tests/sheet-rise.test.mjs`.

### Changed

- Page positions read while a section may be held go through `motion.ts`: the engine's measuring, the fold and
  strip step buttons, Experience's step jump and the `scrollTo` action. A sticky box reports where it is stuck, so
  these were off by the hold.
- `scripts/layout-guard.mjs`: text in a held section under the sheet rising over it counts as covered, tested where
  the two actually overlap.
- Navbar: the section named in the bar is the last one, in page order, in the middle band, since a held section stays
  under the one rising over it (it used to name Field log while About filled the screen).

## 2026-12-24 — Products and events in the work carousel (owner request)

### Added
- Home's curved work carousel shows events too: a **Products · Events** switch above the centre card (each side with
  its count; Products is the default) swaps the cards in the same strip. Event cards use the event's photo, or the
  linked project's picture when it has none; the caption gives kind, place and month and the outcome as an outlined
  chip, and opening one goes to the event page. Mockup: "Products and events carousel".
- `project_scenes` props (curve variant): `events` and `sourceLabels` (switch and step-button names), both optional;
  the block also emits `onEventOpen`. `config/pages/home.json` binds `content.events` and adds the copy and action.
  The grid fallback (no WebGL) shows the same switch above the grid.
- Field log stays on home; whether events replace it there is the owner's call (baseline lock).
- Removed the unused `viewLabels` prop of `project_scenes` (the carousel/grid switch went with DS3; no page sends it,
  and unknown props are dropped), which keeps initial JS within its 130 KB budget.

## 2026-12-24 — Work strip draws on the live site; tests aware of sheet rise

### Fixed
- The curved work strip was empty on the live site: product pictures come from the R2 media domain, and WebGL refuses
  a picture from another host that was not loaded with CORS (`Tainted canvases may not be loaded`). Card pictures now
  load with `crossOrigin = "anonymous"`. Until the bucket allows `GET` from the site origin (owner task, see
  `docs/redesign/MEDIA.md` §5), such a picture fails to load and its card is drawn as the diagram instead.
- Curved-strip titles carry `project-scene-title-text` again (title morph, dashboard preview test).
- Browser tests that scroll into home's curved strip or Field log measure with sheet-rise holds released, as the site does.
- Dashboard e2e: the design-and-pages test hides About instead of Services, which left home with DS2.

## 2026-12-24 — Claude Code connects to the portfolio MCP endpoint

### Fixed
- `vercel.json`: `/.well-known/*` is forwarded to the API. Vercel's page fallback answered Claude Code's OAuth
  discovery requests with the site's HTML, so `claude mcp list` failed with "JSON Parse error: Unrecognized token '<'";
  the API answers with a JSON 404 and the client uses the agent token.
- `e2e/deep-link`: "a visitor who scrolls first is not pulled back" reads the visitor's position once the wheel glide has
  stopped, not at a fixed 600 ms (on CI the inertia tail was still moving, failing main since #43 by 8 px).

## 2026-12-24 — How I engineer note without a count

### Changed
- `config/pages/home.json`: the How I engineer note reads "What I can own end to end, …" instead of "Five things …",
  since the owner's services now hold six capabilities (and may change again from the dashboard).

## 2026-12-24 — Browser tests wait for the page to hold still; CI keeps traces of failures

### Fixed
- Flaky `e2e` job on CI (PRs #44, #45, main). One cause behind all three: a pointer action that finds its target
  moving makes Playwright retry with forced scrolls (end, centre, start alignment), and the page's smooth scrolling
  plays those scrolls after the action has aimed. Reproduced at 12× CPU throttling (CDP) with 8 workers.
  - `stack.spec` "hovering a tile…": the tiles' entrance wave was still running (`planeAtRest` watched the plane only),
    the hover retried, and the forced scroll left the cursor on gRPC, so Node.js read `connected`.
  - `engineering.spec` "picking a discipline…": scroll picks a discipline and the buttons resize for about 150 ms;
    the test clicked after two frames + 50 ms, so a retry's scroll could let scroll pick another discipline and swap
    the panel (and the focused card) before Enter.
  - `project-routes.spec` "a row click… Escape returns to the index where it was": the strip's captions are stacked
    and only the centre card's takes the pointer; the click came before the strip had made Northstar current, the
    retry scrolled the page, and on close the read caught a glide back mid-flight (3055 / 3214 instead of 3330).
  - New `e2e/settle.ts` `untilStill()`: same box for 8 frames and no finite CSS animation or transition running inside.
    The stack and engineering tests use it; caption clicks (project-routes, case-study) wait for `data-current`.
- Curved strip (`ProjectCurveView`): closing a case study with Escape glided the page to the card's whole step, because
  the focus handed back to the caption counted as keyboard focus and brought "its" card to the centre. Focus on the
  caption of the card that is already in the centre now leaves the page where it is; Tab to another caption still
  brings its card there. New test: "Escape leaves the curved strip where it was, also between two cards".

### Changed
- CI e2e: `trace: "retain-on-failure"` and an HTML report (`playwright.config.ts`, CI only; local runs keep traces off),
  uploaded as the `playwright-report-<attempt>` artifact when the job fails. `pnpm test:e2e` no longer forces
  `--trace off` on the command line, so the config decides. Retries stay at 0.

### Regression Testing
- `pnpm exec tsc --noEmit` clean. `pnpm test`: 162 of 163 pass; the one failure, "existing database migrations are
  unchanged", is this Windows checkout's line endings (the file is unchanged in git; CI on Linux passes it).
- `pnpm test:e2e` (own server): 143 passed, 25 skipped. The four touched specs ×10 on both projects, 8 workers: 440
  passed. Stack hover ×24 at 12× CPU throttling: 24 passed (failed about 1 in 12 before). Headless Chromium, simulated
  input; no physical device.

### Notes
- Locally, Playwright reuses any server already on port 4318 (`reuseExistingServer`), which may be another checkout's;
  set `E2E_PORT` to test this checkout's code.

## 2026-12-24 — Owner review: one Work strip, no Field log, no footer links

The owner reviewed the live site on 2026-12-24 and approved these changes ("yes, go ahead").

### Changed
- Work strip (`ProjectCurveView.tsx`): the carousel holds the products and then the events in one strip, so scrolling
  past the last product carries on into the events, and only after the last event does the page move on ("when the
  projects are finished it should automatically show the events"). The Products · Events switch now follows the centre
  card and jumps to the first card of a part. The grid fallback still shows one part at a time behind the switch.
  Captions and cards carry `data-kind="product|event"`.

### Removed (owner-approved, baseline `2026-12-24b`)
- Home: the Field log section (`events_list`, its "View all events" link). Events live in the Work strip; `/events` and
  the event pages stay.
- Site chrome: the page-links row above the footer (`site-pages`). Page headers keep their page links.

### Tests
- `curve-events`, `schema-engine`, `stack-depth`, `content-architecture`, `sheet-rise`, `work-curve`, and the browser
  specs `events` and `event-page` now check the events in the Work strip instead of the Field log.

## 2026-12-25 — Case-study structure, phase 1: fact sheet, media stage, numbered parts

The owner approved the case-study redesign mockups (ten-section Blueprint page, phone, dashboard editor) on
2026-12-25. This is phase 1 of four: structure and media. Diagrams, the new sections (Frontend, Backend, Data,
Integrations, Running it, AI engineering) and the per-section dashboard tabs come in later phases.

### Added
- Content model (all optional, additive): `facts` (cover fact sheet, up to 8), `walkthroughChapters` (start in
  seconds + name, up to 12), `screens` and `photos` (image or video with an optional caption, up to 12 each) on
  project metadata; labels `media`, `walkthroughTab`, `screens`, `photos`, `chapters` under `labels.caseStudy`,
  defaulting from `src/schema/labelDefaults.ts`. Uploaded screens and photos are copied by the build like other media.
- Case study: the fact sheet beside the title (under it when there is a cover visual or on phones); one media stage
  (`src/blocks/MediaStage.tsx`) with Walkthrough / Screens / Photos tabs (ARIA tabs: arrow keys, Home, End; only kinds
  with content get a tab); chapter buttons under the walkthrough that start or seek the video and mark the chapter
  playing; parts numbered 01, 02 … in the contents and above each title (decorative, the names stay as they were).
- Dashboard → Projects → Essentials: Walkthrough chapters, Screens, Photos and Fact sheet fields.
- Baseline `2026-12-25` (migration hashes carried over unchanged from `2026-12-24b`).

### Fixed
- The "Watch the walkthrough" button sat in the middle of the poster and covered the app's own heading on Blueprint;
  it now sits in the poster's bottom-left corner.
- The play button's name ended in the video's alt text (": demo" on Blueprint); it is now only the visible text.
- Count-up results could stay at 0 or half-way when the count never got its frames (a background tab, an observer that
  never fired). They now show the final value until the count really starts, and jump to it if the tab is hidden.

### Tests
- `tests/case-study-structure.test.mjs` (schema, media copy, labels, dashboard fields, editor round trip, numbering)
  and `e2e/case-study-structure.spec.ts` (fact sheet, tabs with keyboard, chapters, play-button position and name,
  numbering), on fixture projects `northstar` and `facility-importer`. Headless Chromium, not a physical device.

### Changed
- Public initial JS budget raised from 130 to 131 KB gzip (owner decision, 2026-12-25): the new schema fields and label
  defaults add about 0.2 KB to the first load (now 130.1 KB). `scripts/ux-check.mjs`, `highLevelArchitecture.md` §11
  and `ARCHITECTURE.md` updated.

## 2026-12-25 — Case-study structure, phase 2: diagrams drawn by the site

Phase 2 of the approved case-study redesign: architecture diagrams.

### Added
- `src/blocks/Diagram.tsx`: the site draws a project's diagrams in its own style. Graphs (system, request flow,
  deployment …) put boxes on rows by `tier`, draw boxes sharing a `group` inside one labelled box and write the
  arrows' labels between rows. Selecting a box (click, focus, arrow keys between and along rows; Escape clears)
  lights it and the boxes it talks to and names those links beside it ("Talks to", "Called by"). Sequences show
  numbered messages as bars from sender to receiver; each is read as one sentence, and its note shows when selected.
  Phones get full-width steps with the route written above. Every diagram has a Diagram / As text switch.
- The Architecture part shows every diagram as a tab (`title`, else caption, else description), also above a tier
  stack: until now a project with tiers hid its diagrams (live: SynthGraph's system diagram now shows).
  Sequence diagrams were not shown at all before.
- `src/primitives/Tabs.tsx`: one ARIA tabs component for the media stage and the diagrams.
- Content model (optional, additive): diagram box `tier` (1 = top) and `group`, diagram `title`, sequence step
  `note`; labels `diagram`, `asText`, `talksTo`, `calledBy`, `diagramHint` with defaults.
- Dashboard → Projects → Architecture → Diagrams: Row, Group, Tab name and Note fields.
- Baseline `2026-12-25b` (migration hashes carried over unchanged).

### Changed
- The old one-line diagram (boxes joined by arrows) is replaced by the renderer above; it keeps the `cs-diagram` class.

### Tests
- Unit: schema fields, rows and groups, dashboard fields, label defaults. Browser (`e2e/case-study-structure.spec.ts`,
  fixture `northstar`): tabs, groups, selection and links, arrow keys, the text view, sequence names, notes and keys.
  Headless Chromium, not a physical device.

## 2026-12-31 — Website audit fixes

The owner's website audit (31 Dec 2026), worked through as `auditTaskList.md`. Every finding was re-checked on the
live site first. One more was found: every page also carried `<meta name="robots" content="noindex, nofollow">`.

### Changed
- **Search engines may index the site.** A leftover Figma setting (`.figma/make/site.json`, `robots.index: false`)
  wrote `robots.txt` with `Disallow: /` and a `noindex` tag on every page. It is on now. The build writes
  `robots.txt` (`Allow: /`, `Disallow: /admin/`, the sitemap address); the dashboard keeps its `noindex` header.
- **Real 404s.** `vercel.json` sets `framework: null`, `outputDirectory: dist`, `buildCommand: pnpm build`: Vercel's
  Vite preset answered every unknown address with the home page and status 200. The rewrites and headers are
  unchanged. To verify on the Vercel preview: an unknown address must return 404.html with status 404.
- The section number in dark sections (Products, Experience) takes the label's light tone: muted grey on near-black
  was about 3:1 (WCAG 1.4.3).
- The logo and "Back to top" are at least 24 px tall (WCAG 2.5.8).
- "Open the case study" and "Read the role" links in How I engineer name the project or role for screen readers
  ("Open the case study: SynthGraph"); the visible text is unchanged (WCAG 2.4.4).

### Added
- `sitemap.xml` (every page the build writes, plus event pages) and Person structured data (schema.org) on the home
  page, from content: name, role, summary, location, profile links.
- Skip link (`skip_link`, first in the chrome): "Skip to content", visible on focus, moves focus to `<main id="main">`
  (WCAG 2.4.1). Label `labels.skipToContent` with a default.
- **What you are looking for:** `contact.facts` (up to six label/value pairs: role type, hours, start date, location,
  languages), shown on the home hero's first screen (phones too) and in Contact. Dashboard → Site content → Contact.
- **CV in Contact:** the CV download now also shows in Contact (it already showed in the hero and footer once a CV is
  uploaded under Site content → CV link).
- **Impressum and privacy pages:** `pages.impressum` and `pages.privacy` (heading, share description, text sections),
  pages `/impressum` and `/privacy` (`prose` block) and footer links. Each page and link exists only once filled in.
  Dashboard → Site content → Pages.
- Theme token `z.skip`. Baseline `2026-12-31` (migration hashes carried over unchanged).

### Owner to do
- Fill in the facts, upload the CV, and decide on and fill in the Impressum and privacy text (legal question).
- After deploy: Google Search Console: verify the domain, submit `https://abinashanand.de/sitemap.xml`.
- Content review (audit fix 4): claims you can defend in depth; headline and slogans.

### Tests
- Unit (`tests/website-audit.test.mjs`): robots, sitemap, Person data, build output, Vercel settings, CV in Contact,
  skip link. Browser (`e2e/website-audit.spec.ts`, fixture): skip link, facts on the first screen and in Contact,
  24 px targets, link names, legal pages, dark-section contrast. Headless Chromium, not a physical device.
