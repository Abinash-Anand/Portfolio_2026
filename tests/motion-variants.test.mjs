import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createLoader, root } from "./helpers/app.mjs";

// Motion review variants (docs/motion/HILL_CLIMB.md): only existing motion tokens, only theme-grammar values.
const load = createLoader();
const { parseMotionVariants, motionVariantCss } = load("src/schema/motionVariants.ts");
const { parseTheme } = load("src/schema/theme.ts");
const theme = parseTheme(JSON.parse(readFileSync(`${root}/config/theme.json`, "utf8")));
const file = JSON.parse(readFileSync(`${root}/config/motion-variants.json`, "utf8"));

test("the round's variants are valid and override only motion tokens", () => {
  const parsed = parseMotionVariants(file, theme);
  assert.ok(Object.keys(parsed.variants).length > 0);
  for (const name of Object.keys(parsed.variants)) {
    const css = motionVariantCss(parsed, name);
    assert.match(css, /^:root:root\{(--(ease|duration)-[a-z0-9-]+:[^;{}]+;?)+\}$/, name);
  }
  assert.equal(motionVariantCss(parsed, "zz"), null);
});

test("a variant cannot invent tokens or inject CSS", () => {
  const variant = (motion) => ({ round: 1, variants: { x: { label: "x", change: "x", motion } } });
  assert.throws(() => parseMotionVariants(variant({ duration: { glacial: "900ms" } }), theme), /no duration token "glacial"/);
  assert.throws(() => parseMotionVariants(variant({ duration: { quick: "1s;color:red" } }), theme));
  assert.throws(() => parseMotionVariants(variant({ ease: { out: "url(x)" } }), theme));
  assert.throws(() => parseMotionVariants(variant({ color: { ink: "#f00" } }), theme));
});
