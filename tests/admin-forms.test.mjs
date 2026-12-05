import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { sectionForms } from "../admin/forms/sections.ts";
import { humanize } from "../admin/forms/spec.ts";
import { PortfolioDocumentSchema } from "../src/schema/content.ts";
import { root } from "./helpers/app.mjs";

// Dashboard forms (lowLevelArchitecture.md §12): every site section has a form, and every field a form names exists in
// the real content with the shape the field edits, so no section needs JSON for normal edits.

const document = JSON.parse(readFileSync(resolve(root, "portfolio.json"), "utf8"));
const sectionKeys = Object.keys(PortfolioDocumentSchema.shape).filter((key) => !["schemaVersion", "fixture", "projects", "events"].includes(key));

function check(spec, value, path) {
  const where = path.join(".") || "(root)";
  const optional = "optional" in spec && spec.optional;
  if (value === undefined) { assert.ok(optional || spec.kind === "list", `${where}: required by the form but missing in portfolio.json`); return; }
  switch (spec.kind) {
    case "text": case "textarea": case "url": case "email": case "date": case "select": assert.equal(typeof value, "string", where); break;
    case "month": assert.ok(typeof value === "string" || (value === null && spec.now), where); break;
    case "toggle": assert.equal(typeof value, "boolean", where); break;
    case "lines": case "chips": case "refs": assert.ok(Array.isArray(value) && value.every((item) => typeof item === "string"), where); if (spec.count) assert.equal(value.length, spec.count, where); break;
    case "usedIn": assert.ok(Array.isArray(value), where); break;
    case "number": assert.equal(typeof value, "number", where); break;
    case "group": if (value !== null) for (const field of spec.fields) check(field, field.key === "" ? value : value[field.key], field.key === "" ? path : [...path, field.key]); break;
    case "list": assert.ok(Array.isArray(value), where); value.forEach((item, index) => spec.fields.forEach((field) => check(field, field.key === "" ? item : item[field.key], field.key === "" ? [...path, index] : [...path, index, field.key]))); break;
    case "variant": {
      const variant = spec.variants.find((entry) => entry.value === value[spec.discriminant]);
      assert.ok(variant, `${where}: the form has no “${value[spec.discriminant]}” type`);
      for (const field of variant.fields) check(field, value[field.key], [...path, field.key]);
      break;
    }
    case "auto": assert.equal(typeof value, "object", where); break;
    case "resume": assert.ok(value === null || typeof value === "object", where); break;
    case "json": break;
  }
}

test("every site section has exactly one form", () => {
  assert.deepEqual(sectionForms.map((form) => form.key).sort(), sectionKeys.sort());
});

test("every form field exists in the real content with the shape it edits", () => {
  for (const form of sectionForms) check(form.root, document[form.key], [form.key]);
});

test("no form uses raw JSON for a whole section; JSON is limited to rare structured values", () => {
  const json = [];
  const walk = (spec, path) => {
    if (spec.kind === "json") json.push([...path, spec.key].join("."));
    for (const field of spec.fields ?? []) walk(field, [...path, spec.key].filter(Boolean));
  };
  for (const form of sectionForms) { assert.notEqual(form.root.kind, "json", form.key); walk(form.root, [form.key]); }
  assert.deepEqual(json, [], "no site section uses a JSON box (D5.2)");
});

test("site content is grouped like the website and every section says where it is shown (D5.1, D5.3)", async () => {
  const { siteAreas } = await import("../admin/forms/sections.ts");
  for (const form of sectionForms) {
    assert.ok(siteAreas.includes(form.area), `${form.key}: unknown area ${form.area}`);
    assert.match(form.shownOn, form.area === "Not shown on the current site" ? /^Not shown/ : /^Shown on: /, form.key);
  }
  assert.deepEqual(sectionForms.filter((form) => form.area.startsWith("Not shown")).map((form) => form.key), ["about"]);
});

test("labels read as words", () => {
  assert.equal(humanize("backToTop"), "Back to top");
  assert.equal(humanize("author_reported"), "Author reported");
});

test("event and case-study forms only name fields their schemas define", async () => {
  const { eventFields, caseStudyFields } = await import("../admin/forms/content.ts");
  const { EventSchema, CaseStudySchema } = await import("../src/schema/content.ts");
  const keys = (schema) => Object.keys(schema.shape ?? schema.def?.in?.shape ?? schema.def?.schema?.shape ?? {});
  const eventKeys = keys(EventSchema);
  for (const field of eventFields) assert.ok(eventKeys.includes(field.key), `event field ${field.key}`);
  const studyKeys = keys(CaseStudySchema);
  for (const field of caseStudyFields) assert.ok(studyKeys.includes(field.key), `case-study field ${field.key}`);
  assert.ok(eventKeys.length > 0 && studyKeys.length > 0);
});

test("project metadata fields match the shared schema and repository content", async () => {
  const { projectFields } = await import("../admin/forms/content.ts");
  const { ProjectMetadataSchema } = await import("../src/schema/content.ts");
  const keys = Object.keys(ProjectMetadataSchema.shape ?? ProjectMetadataSchema.def?.in?.shape ?? {});
  for (const field of projectFields) assert.ok(keys.includes(field.key), field.key);
  const { architectureFields } = await import("../admin/forms/content.ts");
  for (const field of architectureFields) assert.ok(keys.includes(field.key), field.key);
  for (const project of document.projects) {
    for (const field of projectFields) check(field, project.metadata[field.key], ["projects", project.slug, field.key]);
  }
});

test("contrast warnings use the WCAG ratio, and every pair names real colour tokens", async () => {
  const { contrastRatio, contrastPairs } = await import("../admin/forms/contrast.ts");
  assert.equal(contrastRatio("#000000", "#ffffff").toFixed(2), "21.00");
  assert.equal(contrastRatio("#fff", "#fff"), 1);
  assert.ok(Math.abs(contrastRatio("#777777", "#ffffff") - 4.48) < 0.01);
  assert.equal(contrastRatio("not a colour", "#fff"), null);
  const theme = JSON.parse(readFileSync(resolve(root, "config/theme.json"), "utf8"));
  for (const pair of contrastPairs) assert.ok(theme.color[pair.text] && theme.color[pair.background], `${pair.text} on ${pair.background}`);
});

test("a code chunk missing after a deploy becomes a plain 'reload' message; other failures pass through (D0.1)", async () => {
  const { loadModule, StaleDashboard, STALE_DASHBOARD } = await import("../admin/staleBuild.ts");
  for (const text of ["Failed to fetch dynamically imported module: https://abinashanand.de/assets/video-old.js", "Importing a module script failed.", "error loading dynamically imported module"]) {
    await assert.rejects(loadModule(() => Promise.reject(new TypeError(text))), (error) => error instanceof StaleDashboard && error.message === STALE_DASHBOARD);
  }
  await assert.rejects(loadModule(() => Promise.reject(new Error("disk full"))), /disk full/);
  assert.equal(await loadModule(() => Promise.resolve(42)), 42);
});

test("project editor forms use no raw JSON, and every repository case study fits their structured fields (D3.2)", async () => {
  const forms = await import("../admin/forms/content.ts");
  const json = [];
  const walk = (spec, path) => {
    if (spec.kind === "json") json.push([...path, spec.key].join("."));
    for (const field of spec.fields ?? []) walk(field, [...path, spec.key]);
    for (const variant of spec.variants ?? []) for (const field of variant.fields) walk(field, [...path, spec.key, variant.value]);
  };
  for (const spec of [...forms.projectFields, ...forms.caseStudyFields, ...forms.architectureFields, ...forms.principleFields]) walk(spec, []);
  assert.deepEqual(json, []);
  const studies = document.projects.map((project) => [project.slug, project.metadata.caseStudyContent]).filter(([, study]) => study);
  assert.ok(studies.length > 0);
  for (const [slug, study] of studies) for (const field of forms.caseStudyFields) check(field, study[field.key], ["projects", slug, "caseStudyContent", field.key]);
});

test("project completeness counts only what the site shows, per editor tab (D3.3)", async () => {
  const { completeness, score, filled } = await import("../admin/completeness.ts");
  assert.equal(filled(["", "  "]), false);
  assert.equal(filled({ paragraphs: ["", "x"] }), true);
  const empty = completeness({ title: "X" });
  assert.equal(score(empty.essentials), "1/9");
  assert.equal(score(empty.story), "0/4");
  const synth = document.projects.find((project) => project.slug === "synthgraph").metadata;
  const parts = completeness(synth);
  assert.equal(score(parts.story), "4/4");
  assert.equal(parts.architecture.find((part) => part.label === "Layer chapters").filled, Boolean(synth.layers?.length));
});
