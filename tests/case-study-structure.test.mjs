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
  assert.deepEqual({ ...CASE_STUDY_LABELS }, {
    media: "Media", walkthroughTab: "Walkthrough", screens: "Screens", photos: "Photos", chapters: "Chapters",
    diagram: "Diagram", asText: "As text", talksTo: "Talks to", calledBy: "Called by", diagramHint: "Select a box or a step to see its details.",
  });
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

// Phase 2 (case-study diagrams, 2026-12-25): diagrams drawn by the site, from boxes with an optional row and group.
test("diagram boxes take a row and a group, diagrams a tab name, sequence steps a note; all optional", async () => {
  const { CaseStudySchema } = await import("../src/schema/content.ts");
  const study = (visual) => ({ projectSlug: "blueprint", visuals: [visual] });
  const graph = { id: "system", title: "System", kind: "architecture-diagram", description: "The system.", nodes: [{ id: "api", label: "API", tier: 2, group: "Server" }, { id: "web", label: "Web", tier: 1 }], connections: [{ from: "web", to: "api", label: "/api/*" }] };
  assert.ok(CaseStudySchema.safeParse(study(graph)).success);
  assert.ok(!CaseStudySchema.safeParse(study({ ...graph, nodes: [{ id: "api", label: "API", tier: 0 }] })).success, "rows start at 1");
  const sequence = { id: "recall", kind: "sequence-flow", description: "One recall.", participants: [{ id: "web", label: "Web" }, { id: "api", label: "API" }], steps: [{ from: "web", to: "api", message: "POST /recall", note: "Returns 202 at once." }] };
  assert.ok(CaseStudySchema.safeParse(study(sequence)).success);
});

test("boxes go on rows by tier (untiered last) and stay together by group", () => {
  const { diagramRows, groupRuns } = createLoader()("src/blocks/Diagram.tsx");
  const plain = [{ id: "a", label: "A" }, { id: "b", label: "B" }];
  assert.deepEqual(JSON.parse(JSON.stringify(diagramRows(plain).map((row) => row.map((node) => node.id)))), [["a", "b"]], "no tiers: one row in order");
  const tiered = [{ id: "db", label: "DB", tier: 3 }, { id: "web", label: "Web", tier: 1 }, { id: "x", label: "X" }, { id: "api", label: "API", tier: 2 }];
  assert.deepEqual(JSON.parse(JSON.stringify(diagramRows(tiered).map((row) => row.map((node) => node.id)))), [["web"], ["api"], ["db"], ["x"]]);
  const row = [{ id: "a", label: "A", group: "G" }, { id: "b", label: "B" }, { id: "c", label: "C", group: "G" }];
  assert.deepEqual(JSON.parse(JSON.stringify(groupRuns(row).map((run) => [run.group ?? null, run.nodes.map((node) => node.id)]))), [["G", ["a", "c"]], [null, ["b"]]]);
});

test("the dashboard edits a box's row and group, a diagram's tab name and a step's note", async () => {
  const forms = await import("../admin/forms/content.ts");
  const all = JSON.stringify(Object.values(forms).filter(Array.isArray));
  for (const key of ['"key":"tier"', '"key":"group"', '"key":"title","label":"Tab name"', '"key":"note"']) assert.ok(all.includes(key), key);
});
