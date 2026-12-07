import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { inventory, root } from "../scripts/baseline.mjs";

// The locked baseline (BASELINE.md): later work may add, never remove. Every list in the newest baseline/*.json must
// still be fully present; database migrations that existed then must be byte-identical (new ones may follow).
const name = readdirSync(`${root}/baseline`).filter((file) => file.endsWith(".json")).sort().at(-1);
const baseline = JSON.parse(readFileSync(`${root}/baseline/${name}`, "utf8"));
const current = await inventory();
const missing = (before, now) => before.filter((item) => !now.includes(item));
const hint = `Removing or renaming locked parts needs the owner's approval; see BASELINE.md (baseline ${baseline.name}).`;

for (const key of ["registeredTypes", "routes", "themeTokens", "siteKeys", "contentFields", "apiEndpoints", "dashboardScreens", "blocks", "primitives", "tests"]) {
  test(`baseline ${baseline.name}: nothing removed from ${key}`, () => {
    assert.deepEqual(missing(baseline[key], current[key]), [], `${key} lost locked entries. ${hint}`);
  });
}

test(`baseline ${baseline.name}: every page and the blocks on it are still there`, () => {
  for (const [page, types] of Object.entries(baseline.pages)) {
    assert.ok(current.pages[page], `page ${page} was removed. ${hint}`);
    assert.deepEqual(missing(types, current.pages[page]), [], `page ${page} lost blocks. ${hint}`);
  }
});

test(`baseline ${baseline.name}: existing database migrations are unchanged`, () => {
  for (const [file, hash] of Object.entries(baseline.migrations)) {
    assert.equal(current.migrations[file], hash, `migration ${file} was ${current.migrations[file] ? "edited" : "removed"}; add a new migration instead. ${hint}`);
  }
});
