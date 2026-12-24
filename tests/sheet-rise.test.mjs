import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

// Sheet rise (owner choice A, 2026-12-24, "Section transitions" mockup): every home section slides up over the one
// before it, which holds its last screen and dims; reduced motion keeps sections simply following each other.
const read = (path) => readFileSync(resolve(import.meta.dirname, "..", path), "utf8").replace(/\r\n/g, "\n");

test("every home section after the hero rises over the one before it, from JSON", () => {
  const home = JSON.parse(read("config/pages/home.json"));
  const nodes = [];
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      if (typeof value.type === "string" && typeof value.id === "string") nodes.push(value);
      Object.values(value).forEach(walk);
    }
  };
  walk(home);
  for (const id of ["work", "experience", "engineering", "about", "contact"]) {
    assert.equal(nodes.find((node) => node.id === id)?.props?.enter, "rise", `${id} rises`);
  }
  assert.match(read("src/primitives/Section.tsx"), /enter: z\.enum\(\["rise"\]\)\.optional\(\)/);
  assert.match(read("src/primitives/Section.tsx"), /data-enter=\{enter\}/);
  assert.match(read("src/blocks/Contact.tsx"), /enter: z\.enum\(\["rise"\]\)\.optional\(\)/);
});

test("the engine measures with the holds let go and writes the hold, the cover and the release", () => {
  const engine = read("src/useParallaxEngine.ts");
  assert.match(engine, /withHoldsReleased\(measureReleased\)/, "page positions are read with every hold let go");
  assert.match(engine, /writeVariable\(held, "--hold-top", `\$\{Math\.min\(0, Math\.round\(viewportHeight - held\.offsetHeight\)\)\}px`\)/);
  assert.match(engine, /const cover = clamp\(\(viewportHeight - top\) \/ viewportHeight\);/);
  assert.match(engine, /const free = top < -viewportHeight \* 0\.5;/, "a hold is let go half a screen after it is covered");
  // A released hold must not keep its sticky offset as a relative one (measured tops were off by the hold).
  const css = read("src/index.css");
  assert.match(css, /\.holds-measuring \[data-held\] \{ position:relative;top:auto; \}/);
  assert.match(css, /\[data-held\]:not\(\[data-hold-free\]\) \{ position:sticky;top:var\(--hold-top, 0px\); \}/);
  // Fold in half (owner review 2026-12-24, mockup board 2 option B): the flap and the shadow follow --cover, and
  // the folded sheet tips back only while data-hold-tip is set, so a resting section carries no 3D transform.
  assert.match(css, /--fold:clamp\(0, var\(--cover, 0\) \/ \.7, 1\);--tip:clamp\(0, \(var\(--cover, 0\) - \.72\) \/ \.28, 1\)/);
  assert.match(css, /\[data-held\]::before \{[^}]*transform:perspective\(1400px\) rotateX\(calc\(-180deg \+ var\(--fold\) \* 180deg\)\);backface-visibility:hidden;/);
  assert.match(css, /\[data-held\]\[data-hold-tip\]:not\(\[data-hold-free\]\) \{[^}]*transform:scale\(calc\(1 - var\(--tip\) \* \.08\), calc\(1 - var\(--tip\) \* \.3\)\); \}/, "a flat tip never swings hidden content into view");
  assert.match(css, /\.holds-measuring \[data-held\]\[data-hold-tip\] \{ transform:none; \}/, "measuring sees no tip");
  assert.match(engine, /const tip = cover > 0\.72 && !free;/);
  assert.match(engine, /element\.removeAttribute\("data-hold-tip"\);/);
  const block = css.slice(css.indexOf("/* Sheet rise (owner choice A"));
  assert.match(block, /^\/\* Sheet rise[\s\S]*?\*\/\n@media \(prefers-reduced-motion: no-preference\) \{/, "reduced motion holds nothing");
});

test("jumps and the navbar read sections from their own place, not where a hold keeps them", () => {
  assert.match(read("src/blocks/foldScene.ts"), /const top = pageTop\(element\) \+/);
  assert.match(read("src/blocks/ProjectCurveView.tsx"), /const top = pageTop\(element\) \+/);
  assert.match(read("src/blocks/ExperienceTimelineView.tsx"), /scrollIntoViewUnheld\(step,/);
  assert.match(read("src/engine/actions.ts"), /scrollIntoViewUnheld\(target,/);
  assert.match(read("src/chrome/Navbar.tsx"), /filter\(\(section\) => inBand\.has\(section\)\)\.pop\(\)/, "the section in view is the last one in the band");
});
