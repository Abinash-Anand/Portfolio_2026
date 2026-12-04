import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { EventSchema, PortfolioDocumentSchema, ProjectMetadataSchema } from "../src/schema/content.ts";
import { SECTION_FORM_SPECS } from "../admin/forms/sectionSpecs.ts";

const root = resolve(import.meta.dirname, "..");
const document = JSON.parse(readFileSync(resolve(root, "portfolio.json"), "utf8"));

test("dashboard has structured forms for every content section named in §12", () => {
  for (const key of ["person", "experience", "education", "technologies", "engineeringPrinciples", "services", "contact", "labels"]) {
    assert.ok(SECTION_FORM_SPECS[key]?.length, `${key} needs a form specification`);
    assert.equal(PortfolioDocumentSchema.shape[key].safeParse(document[key]).success, true, `${key} form starts from valid site content`);
  }
});

test("structured form specifications are registered only for actual site sections", () => {
  for (const key of Object.keys(SECTION_FORM_SPECS)) assert.ok(key in PortfolioDocumentSchema.shape, `${key} is not a site content section`);
});

test("event and project chapter form values match their shared Zod contracts", () => {
  assert.equal(EventSchema.safeParse({ slug: "field-log", kind: "talk", title: "Field Log", start: "2026-12-04", links: [] }).success, true);
  assert.equal(ProjectMetadataSchema.safeParse({
    schemaVersion: 1,
    title: "Field Notes",
    disciplines: ["frontend"],
    caseStudyContent: { projectSlug: "field-notes", overview: { title: "Overview", paragraphs: ["Structured content"] } },
  }).success, true);
});
