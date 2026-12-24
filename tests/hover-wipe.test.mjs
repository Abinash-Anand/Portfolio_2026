import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

// Button hover, ink wipe (owner review 2026-12-24, mockup board 1 option A): the site's buttons fill from the bottom
// in the opposite tone, the label flips colour and the arrow nudges; keyboard focus shows the same, from tokens only.
const css = readFileSync(resolve(import.meta.dirname, "..", "src/index.css"), "utf8").replace(/\r\n/g, "\n");
const block = css.slice(css.indexOf("/* Button hover · ink wipe"));
const buttons = ".hero-action,.nav-contact,.social-links a,.project-scene-cta";

test("the wipe fills from the bottom with the button's own fill colour, on hover and on keyboard focus", () => {
  assert.ok(block.length > 0, "the ink-wipe block exists");
  assert.match(block, new RegExp(`:is\\(${buttons.replace(/\./g, "\\.")}\\)::before \\{ content:"";position:absolute;inset:0;z-index:-1;background:var\\(--wipe-fill\\);transform:scaleY\\(0\\);transform-origin:50% 100%;`));
  assert.match(block, /\):focus-visible::before \{ transform:scaleY\(1\); \}/, "keyboard focus fills too");
  assert.match(block, /@media \(hover: hover\) \{\n  :is\([^)]*\):hover \{ color:var\(--wipe-ink\);transform:none; \}/, "pointer hover only where hover exists");
});

test("each ground names its fill and label colours from theme tokens", () => {
  assert.match(block, /\{ --wipe-fill:var\(--color-ink\);--wipe-ink:var\(--color-paper\);position:relative;isolation:isolate;overflow:hidden; \}/);
  assert.match(block, /\.hero-cine \.hero-action,\.nav\[data-tone="dark"\]:not\(\[data-menu="open"\]\) \.nav-contact,\.contact \.social-links a \{ --wipe-fill:var\(--color-light\);--wipe-ink:var\(--color-ink\); \}/);
  assert.doesNotMatch(block.slice(0, block.indexOf("\n}\n", block.indexOf("prefers-reduced-motion")) + 3), /#[0-9a-f]{3,6}\b|rgba?\(/i, "no raw colours");
});

test("motion only without reduced motion; the label colour still flips", () => {
  assert.match(block, /@media \(prefers-reduced-motion: no-preference\) \{\n  :is\([^)]*\) \{ transition:color var\(--duration-base\) var\(--ease-out\)/);
});
