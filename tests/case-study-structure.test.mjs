import assert from "node:assert/strict";
import test from "node:test";
import { ProjectMetadataSchema } from "../src/schema/content.ts";
import { CASE_STUDY_LABELS } from "../src/schema/labelDefaults.ts";
import { projectFields } from "../admin/forms/content.ts";
import { mediaAssets } from "../src/app/application/mediaAssets.ts";
import { normalizeProjectMetadata } from "../src/app/application/normalizePortfolio.ts";
import { createLoader } from "./helpers/app.mjs";

// Case-study structure (owner, 2026-12-25): the cover's fact sheet, the walkthrough's chapters and the media stage's
// Screens and Photos. All optional and additive: content without them stays valid and renders as before.

const image = (name) => ({ kind: "image", src: `/images/${name}.webp`, alt: `The ${name} screen`, width: 1600, height: 1000 });
const upload = { kind: "image", asset: { id: "0b6f3c2e-6d1a-4c8e-9f3b-2a7d5e1c4b90", filename: "a1.webp", sha256: "0".repeat(64), size: 10 }, alt: "Plan view", width: 1600, height: 1000 };

test("a project takes facts, walkthrough chapters, screens and photos, and stays valid without them", () => {
  const base = { schemaVersion: 1, title: "Blueprint" };
  assert.ok(ProjectMetadataSchema.safeParse(base).success);
  const full = {
    ...base,
    facts: [{ label: "Status", value: "Live" }, { label: "Team", value: "Solo" }],
    walkthroughChapters: [{ at: 0, label: "Plan a goal" }, { at: 42, label: "Recall" }],
    screens: [{ media: image("plan"), caption: "The plan" }, { media: upload }],
    photos: [{ media: image("demo-day") }],
  };
  const parsed = ProjectMetadataSchema.safeParse(full);
  assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
  assert.ok(!ProjectMetadataSchema.safeParse({ ...base, facts: Array.from({ length: 9 }, (_, index) => ({ label: `L${index}`, value: "v" })) }).success, "at most 8 facts");
  assert.ok(!ProjectMetadataSchema.safeParse({ ...base, walkthroughChapters: [{ at: -1, label: "Before" }] }).success, "chapters start at 0 or later");
  assert.ok(!ProjectMetadataSchema.safeParse({ ...base, screens: [{ media: { ...image("plan"), alt: "" } }] }).success, "screens need alt text");
});

test("uploaded screens and photos are copied by the build like other project media", () => {
  const document = { projects: [{ slug: "blueprint", metadata: { schemaVersion: 1, screens: [{ media: upload }], photos: [{ media: upload }] } }], events: [] };
  assert.deepEqual(mediaAssets(document).map((asset) => asset.filename), ["a1.webp"]);
});

test("the site gets screens and photos, and an uploaded one is served from /media/", async () => {
  const metadata = normalizeProjectMetadata({ slug: "blueprint", metadata: { schemaVersion: 1, screens: [{ media: upload, caption: "Plan" }], facts: [{ label: "Team", value: "Solo" }] } });
  const { mediaSrc } = createLoader()("src/blocks/Media.tsx");
  assert.equal(mediaSrc(metadata.screens?.[0]?.media), "/media/a1.webp");
  assert.equal(metadata.screens?.[0]?.caption, "Plan");
  assert.deepEqual(metadata.facts, [{ label: "Team", value: "Solo" }]);
});

test("media-stage labels have defaults for content published before they existed", () => {
  assert.deepEqual(CASE_STUDY_LABELS, { media: "Media", walkthroughTab: "Walkthrough", screens: "Screens", photos: "Photos", chapters: "Chapters" });
});

test("the dashboard edits the fact sheet, chapters, screens and photos", () => {
  for (const key of ["facts", "walkthroughChapters", "screens", "photos"]) assert.equal(projectFields.find((spec) => spec.key === key)?.kind, "list", key);
});

test("the project editor keeps the new fields through load and save, and drops them when emptied", () => {
  const { toForm, toMetadata } = createLoader()("admin/ProjectEditor.tsx");
  const saved = { schemaVersion: 1, title: "Blueprint", facts: [{ label: "Team", value: "Solo" }], walkthroughChapters: [{ at: 10, label: "Recall" }], screens: [{ media: image("plan") }], photos: [{ media: image("team") }] };
  const form = toForm(saved);
  const { metadata } = toMetadata(form);
  for (const key of ["facts", "walkthroughChapters", "screens", "photos"]) assert.equal(JSON.stringify(metadata?.[key]), JSON.stringify(saved[key]), key);
  assert.ok(!JSON.parse(form.advanced || "{}").facts, "not duplicated in the advanced JSON");
  assert.equal(toMetadata({ ...form, facts: [] }).metadata?.facts, undefined);
});

test("parts are numbered 01, 02 … in order; layer chapters get no number", () => {
  const { numberParts } = createLoader()("src/blocks/CaseStudyView.tsx");
  const parts = numberParts([{ id: "brief", label: "Problem" }, { id: "architecture", label: "Architecture" }, { id: "frontend", label: "Frontend", sub: true }, { id: "decisions", label: "Decisions" }]);
  assert.deepEqual(parts.map((part) => part.number), ["01", "02", undefined, "03"]);
});
