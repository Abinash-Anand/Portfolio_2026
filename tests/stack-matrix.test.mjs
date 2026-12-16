import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createLoader, root } from "./helpers/app.mjs";

// Stack matrix (2026-12-16): each place a tool was used in may carry the owner's note on how; the site gets the places
// as a list (project slug, display name, note) alongside the joined "used in" text the wall shows.
const load = createLoader();
const { PortfolioDocumentSchema } = load("src/schema/content.ts");
const document = JSON.parse(readFileSync(`${root}/fixtures/portfolio.fixture.json`, "utf8"));
const technologies = () => PortfolioDocumentSchema.shape.technologies;

test("a place a tool was used in accepts an optional note, for projects and other places", () => {
  const ok = [{ label: "Frontend", items: [{ name: "TypeScript", usedIn: [{ project: "code-sentinel", note: "Typed contracts" }, { label: "Letstream", note: "Angular migration" }, { project: "facility-importer" }] }] }];
  assert.ok(technologies().safeParse(ok).success);
  assert.ok(!technologies().safeParse([{ label: "x", items: [{ name: "y", usedIn: [{ project: "a", note: "" }] }] }]).success, "an empty note is not a note");
  assert.ok(!technologies().safeParse([{ label: "x", items: [{ name: "y", usedIn: [{ project: "a", extra: "z" }] }] }]).success, "no other fields");
});

test("the site receives each tool's places with their names and notes, next to the joined text", () => {
  const { normalizePortfolio } = load("src/app/application/normalizePortfolio.ts");
  const portfolio = JSON.parse(JSON.stringify(normalizePortfolio(document)));
  const ts = portfolio.technologies.flatMap((group) => group.items).find((item) => item.name === "TypeScript");
  assert.deepEqual(ts.places, [{ name: "Code Sentinel", project: "code-sentinel", note: "Typed contracts shared by the review UI and the API" }]);
  assert.equal(ts.usedIn, ts.places.map((place) => place.name).join(" · "));
  const express = portfolio.technologies.flatMap((group) => group.items).find((item) => item.name === "Express");
  assert.deepEqual(express.places, [{ name: "Internal APIs" }]);
});
