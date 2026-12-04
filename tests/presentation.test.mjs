import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { configPresentation } from "../config/presentation.ts";
import { apiSnapshot } from "../scripts/build-content.ts";
import { snapshotHash } from "../src/app/application/canonicalJson.ts";
import { registeredTypeNames } from "../src/registry/registeredTypes.ts";
import { parsePresentation } from "../src/schema/presentation.ts";
import { loadApp, root } from "./helpers/app.mjs";

// Presentation documents (theme, site, pages) as data the build reads from config/ or from the dashboard's snapshot
// (SCHEMA_DRIVEN_ARCHITECTURE.md §1, task 5.3).

const read = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const realDocument = read("portfolio.json");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const env = { PORTFOLIO_API_URL: "https://api.example-owner.dev/api", PORTFOLIO_BUILD_TOKEN: "t".repeat(40) };
function published(presentation, { tamper } = {}) {
  const hash = snapshotHash(realDocument, presentation, sha);
  const body = { schemaVersion: 1, source: { mode: "api", hash, publishedAt: "2026-12-04T00:00:00.000Z", jobId: "job-1" }, document: realDocument, ...(presentation ? { presentation: tamper ? tamper(presentation) : presentation } : {}) };
  return new Response(JSON.stringify(body), { headers: { etag: `"${hash}"`, "content-type": "application/json" } });
}

test("config/presentation.ts lists every page file, and the registry's types are the plain list the API validates with", () => {
  assert.deepEqual(Object.keys(configPresentation.pages).sort(), readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort());
  assert.deepEqual(configPresentation.site, read("config/site.json"));
  assert.deepEqual(configPresentation.theme, read("config/theme.json"));
  const { load } = loadApp(undefined);
  assert.deepEqual([...registeredTypeNames].sort(), Object.keys(load("src/registry/componentRegistry.ts").componentRegistry).sort());
  parsePresentation(configPresentation, new Set(registeredTypeNames));
});

test("the build accepts a dashboard presentation only when it is valid and covered by the publish hash", async () => {
  const edited = structuredClone(configPresentation);
  edited.theme.color.ink = "#121212";
  const snapshot = await apiSnapshot(env, async () => published(edited), [0]);
  assert.equal(snapshot.presentation.theme.color.ink, "#121212");
  await assert.rejects(apiSnapshot(env, async () => published(edited, { tamper: (value) => ({ ...value, theme: { ...value.theme, color: { ...value.theme.color, ink: "#000000" } } }) }), [0]), /hash mismatch/);
  const unknown = structuredClone(configPresentation);
  unknown.pages.home.children.push({ id: "mystery", type: "mystery_widget" });
  await assert.rejects(apiSnapshot(env, async () => published(unknown), [0]), /unregistered type mystery_widget/);
  const legacy = await apiSnapshot(env, async () => published(undefined), [0]);
  assert.equal(legacy.presentation, undefined, "snapshots from before documents existed still build (from config/)");
});

test("shadow build: an unedited dashboard presentation equals config/; an edited one is reported by path", async () => {
  const { main } = await import("../scripts/build-content.ts");
  const shadow = { ...env, PORTFOLIO_SOURCE: "shadow" };
  const log = console.log;
  console.log = () => {};
  try {
    await main([], shadow, async () => published(structuredClone(configPresentation)));
    const edited = structuredClone(configPresentation);
    edited.pages.home.children.reverse();
    await assert.rejects(main([], shadow, async () => published(edited)), /presentation differs from config\/ at presentation\.pages\.home\.children/);
  } finally {
    console.log = log;
  }
});
