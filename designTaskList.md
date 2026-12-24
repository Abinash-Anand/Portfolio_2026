# Design task list

Owner request (2026-12-24): collect the approved mockups here first, one task per design. **Nothing on this list is
built until the owner says so.** Once all mockups are approved, the owner will ask for the whole list to be built in
order.

Status: `mockup` (being designed) · `approved` (owner signed off, waiting to be built) · `building` · `done` ·
`owner` (needs the owner).

Approved mockups are kept in `docs/design/mockups/<name>/`. Open `index.html` from that folder in a browser; the
folder has the images it needs.

## Rules that apply when building

- `AGENTS.md`, `BASELINE.md` (additive only), `STABILITY_CONTRACT.md`. The mockups use raw colours, pixel sizes and
  their own `requestAnimationFrame` loops; the site build uses theme tokens, content from `portfolio.json`, and the
  shared scene engine (`src/engine/sceneFrames.ts`, one loop).
- **Colour (owner, 2026-12-24):** cards and surfaces use monochrome grounds only (dark, paper or tile greys, photos
  turned towards black and white, a hairline edge on light grounds). Orange is the single accent and lands on one small
  thing at a time: progress lines, corner crosses, the one key figure, the crease glow, hover states. Film grain only on
  the dark scenes; paper sections stay flat with hairline rules.
- Every motion design needs a calm version for reduced motion, for phones where the effect does not fit, and for
  devices without usable WebGL: the content stays readable and reachable by keyboard and screen reader.
- Checks: `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm ux:check`; look at 1440×900 and
  390×844 in a browser.

## Tasks

| ID | Status | Design | Mockup | Done when |
| --- | --- | --- | --- | --- |
| DS1 | done | **Experience as a folding vertical carousel, straight after the Work strip.** See the notes below | `docs/design/mockups/experience-fold/` | Home's Experience section behaves like the mockup on desktop and phone, with the fallbacks below; all checks pass |
| DS2 | done | **How I engineer: Capabilities and Engineering stack merged into one section, on the same fold carousel.** See the notes below | `docs/design/mockups/how-i-engineer/` (scroll to the end; it follows Work and Experience) | One section replaces Capabilities and Engineering stack on home; cards fold like DS1 and open the detail sheet; all checks pass |
| DS3 | done | **Work strip fixes:** no Carousel / Grid switch, and the mockups' film grain on the dark scenes. See the notes below | `docs/design/mockups/experience-fold/` (the Work strip at the top) | The strip has no view switch; the grain on Work and Experience looks like the mockups; all checks pass |

### DS1 — Experience, folding vertical carousel (approved 2026-12-24)

Owner's words: the products keep the curved carousel; as you scroll down "that flow should continue", and Experience
becomes "a vertical carousel … only showing the experience … one entire row and showing one by one", with "that
60 fps thing, all that behavior", and "the more I scroll down, the more it will fold and reveal the next one."
Approval: "I approve this design … I love the design."

What the mockup does:

- **Handover:** after the products strip, the Experience heading ("02 Experience / What I've owned and shipped.")
  passes over the same dark, blurred atrium backdrop with grain; then the Experience stage pins for the length of the
  section.
- **One role per screen:** each role is a full-width card (up to 1240 px wide, about 58% of the screen tall; on
  phones the full width less 16 px each side, 56% tall, with a stacked layout). The role in focus is flat and framed
  by the four corner crosses.
- **The fold:** the cards sit on a drum. Past the top and bottom edges of the card in focus, a card bends over a
  curve (radius about 27% of the card's height) away from the viewer, darkens, and fades out as it turns. At rest the
  next role peeks out as a curved strip under the bottom edge. Scrolling folds the current role back over the top
  while the next one unfolds into place; scroll position settles softly on whole roles.
- **The same motion as the products strip:** the card's sides trail the scroll and the card stretches slightly with
  speed; colour fringes appear at the fold and with speed; a warm glow sits on the crease. WebGL mesh (24×80), one
  texture per role painted from content.
- **Card content:** number and dates, tech list, company (large), role, a large outlined year in the background, and
  three highlights, where a leading figure ("200+", "40%", "25%") is set large; the first figure on each card is the
  orange accent. Grounds alternate as in the mockup (atrium photo for HFT Stuttgart, paper for Letstream, dark for
  Elluminati; switched from orange on 2026-12-24 to keep the monochrome rule); for the build, the ground comes from
  theme tokens or the role's media, not from hardcoded colours.
- **Controls:** a progress rail on the right ("01 / 03" with an accent line; a horizontal rail at the bottom on
  phones), up/down buttons, arrow keys, and "Read the story ↗" on hover or focus of the card in focus, which opens the
  role's existing story overlay. Roles are listed newest first.
- **Accessibility:** a visually hidden list of the roles as buttons (focusing one scrolls to that role) and a polite
  live region announcing the role in focus.

Build notes:

- Replaces the uncommitted `stage` variant of `experience-timeline` on branch `claude/work-curve` (the vertical stage
  with rolling years). Add it as a new variant (for example `fold`), used from `config/pages/home.json`, so existing
  variants and tests stay.
- Reuse what the products strip already has: `src/blocks/curveStrip.ts` (WebGL set-up, disposal without losing the
  context, `failIfMajorPerformanceCaveat`), `src/blocks/curvePosters.ts` (token colours, image cache), the scene-frame
  hook in `src/useParallaxEngine.ts`, `DecodeText` for the heading.
- Fallback for reduced motion, short screens and no WebGL: the compact Experience list already written on the same
  branch (`List` in `src/blocks/ExperienceTimelineView.tsx`).
- The products strip in the mockup is the one already built (`project-scenes` variant `curve`); only Experience is
  new.

### DS2 — How I engineer, capabilities with evidence (approved 2026-12-24)

Owner's question: the Capabilities section (disciplines) and the Engineering stack section (individual tools) say the
same thing, and "this is not a CV". Agreed direction: merge them into one section where every capability points at
evidence, and a tool only ever appears next to where it was used. Owner then asked for "the same effect that we have
created for experience", for the cards to open "a little more about" when clicked, and for no letter-scramble effect.
Approval: "this looks great … I think that's it."

What the mockup does:

- **One section, "03 How I engineer — Every layer, with evidence."** (the title already exists in the site content as
  `sections.engineering`). It replaces both `stack` and `services` on home; Events, About and Contact stay.
- **Five capabilities**, from the existing services: Full-stack development, Frontend engineering, Backend & API design,
  Software architecture, AI-assisted engineering.
- **The DS1 fold carousel on the paper ground:** one full-width card per capability on the same drum, the same liquid
  motion, progress rail (01 → 05), up/down buttons and arrow keys. No grain on this section (paper stays flat).
- **Each card:** number, capability name, a one-sentence "how"; "Proven in" tiles (picture, kicker, name, one line) on
  the right; "With" across the bottom: each tool and where it was used. Phones get a stacked layout (name, how, proof
  rows, up to six tools).
- **Grounds:** dark, tile and sunken greys from the theme, hairline edge on the light ones; pictures have a hairline.
  Orange only on the accents listed in the rules above.
- **It opens:** a "Read more ↗" chip on the card in focus (fills orange on hover); clicking the card opens a detail
  sheet that unfolds from its top edge: the capability's two story paragraphs (from `services[].story`), each proof
  with picture, what was done and a link ("Open the case study ↗" for projects, "Read the role ↗" for roles), and every
  tool with where it was used. Clicking a proof tile opens the sheet scrolled to that proof, highlighted. Escape, ×
  or the backdrop close it; focus stays inside while open and returns to the card.
- **No letter scramble** in this section (heading, titles, tools).

Build notes:

- Real links laid over the painted proof tiles of the card in focus (they switch off while cards move); a full-card
  button under them opens the sheet. Reuse the existing `detail_overlay` / `service_detail` for the sheet.
- Evidence comes from content, not code: tools from `technologies[].items[].usedIn`, proofs per capability need a new
  optional content field (project slugs or role ids plus one line each), added additively to the schema.
- FounderX is hidden on the site and left out. "This portfolio" is used as evidence for Architecture and AI-assisted
  engineering.
- Fallback for reduced motion, short screens and no WebGL: all five as a plain open list (the click-free list from the
  earlier mockup round), nothing to click open.
- Removing `stack` and `services` from home is a removal under `BASELINE.md`: the owner asked for the merge, but confirm
  with the owner when building, keep the block types registered and update the baseline the approved way.

### DS3 — Work strip fixes (approved 2026-12-24)

Owner's words: remove the "carousel grid" options, "I don't want to give the user to change anything"; and "the
background is like grains, like there's some texture, which is something I really like … when you implemented it,
there was no texture … I want you to keep that texture in the website also."

- **No view switch.** Remove the Carousel / Grid toggle (`viewLabels`) from the products strip. The grid stays only as
  the automatic fallback (no WebGL, reduced motion), never as a choice.
- **Film grain like the mockups** on the dark scenes (Work and, with DS1, Experience). The site's `.project-curve-grain`
  uses a soft SVG `feTurbulence` noise that turns mid-grey and nearly disappears at 12% overlay. The mockups paint
  hard per-pixel random noise (160×160, values 0–255, opacity .12, `mix-blend-mode: overlay`, stepped drift,
  still under reduced motion). Use that: a small noise tile generated once or shipped as an image, opacity as a token.
