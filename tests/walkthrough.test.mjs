import assert from "node:assert/strict";
import test from "node:test";
import { DemoVideoSchema, EventSchema, ProjectMetadataSchema } from "../src/schema/content.ts";
import { WALKTHROUGH_LABELS } from "../src/schema/labelDefaults.ts";
import { eventFields, projectFields } from "../admin/forms/content.ts";
import { checkRecordedLength } from "../admin/forms/videoLength.ts";

// Walkthrough video (docs/redesign/MEDIA.md §6): an optional, silent demo of up to 2 min beside the preview media.
const demo = { kind: "video", src: "https://media.example.com/walkthrough.mp4", poster: "https://media.example.com/walkthrough.webp", alt: "How the dashboard works", width: 1920, height: 1080 };

test("a walkthrough is a video with HTTPS or local sources and optional WebVTT captions", () => {
  assert.ok(DemoVideoSchema.safeParse(demo).success);
  assert.ok(DemoVideoSchema.safeParse({ ...demo, captions: "https://media.example.com/walkthrough.vtt" }).success);
  assert.ok(!DemoVideoSchema.safeParse({ ...demo, kind: "image" }).success, "images are not walkthroughs");
  assert.ok(!DemoVideoSchema.safeParse({ ...demo, src: "http://media.example.com/a.mp4" }).success, "HTTPS only");
  assert.ok(!DemoVideoSchema.safeParse({ ...demo, captions: "/captions/a.srt" }).success, "local captions are WebVTT files");
  assert.ok(!DemoVideoSchema.safeParse({ ...demo, alt: "" }).success, "alt text is required");
});

test("projects and events accept an optional demo next to their media, and stay valid without one", () => {
  const project = ProjectMetadataSchema.shape.demo;
  assert.ok(project.safeParse(undefined).success && project.safeParse(demo).success);
  assert.ok(EventSchema.shape.demo.safeParse(undefined).success && EventSchema.shape.demo.safeParse(demo).success);
  assert.ok("media" in ProjectMetadataSchema.shape && "media" in EventSchema.shape, "the preview media field stays");
});

test("the dashboard offers a Walkthrough video field, video only, on projects and events", () => {
  for (const fields of [projectFields, eventFields]) {
    const field = fields.find((spec) => spec.key === "demo");
    assert.equal(field?.kind, "media");
    assert.equal(field?.walkthrough, true);
    assert.equal(field?.label, "Walkthrough video");
    assert.ok(fields.some((spec) => spec.key === "media"), "the preview/cover field stays");
  }
});

test("a compression that came out short (a background tab) is refused; rounding at the end is not", () => {
  assert.equal(checkRecordedLength(99.6, 100), 99.6);
  assert.equal(checkRecordedLength(120, 120), 120);
  assert.throws(() => checkRecordedLength(3, 100), /Only 3\.0 s of 100\.0 s were recorded/);
});

test("walkthrough labels have defaults for content published before they existed", () => {
  assert.deepEqual(WALKTHROUGH_LABELS, { walkthrough: "Watch the walkthrough", captions: "Captions" });
});

test("the project editor keeps a walkthrough through load and save (it was dropped on save, 2026-12-07)", async () => {
  const { createLoader } = await import("./helpers/app.mjs");
  const { toForm, toMetadata } = createLoader()("admin/ProjectEditor.tsx");
  const saved = { schemaVersion: 1, title: "Blueprint", media: { ...demo, alt: "Preview" }, demo };
  const form = toForm(saved);
  assert.deepEqual(form.demo, demo);
  assert.deepEqual(toMetadata(form).metadata?.demo, demo);
  assert.deepEqual(toMetadata(form).metadata?.media, { ...demo, alt: "Preview" }, "the preview stays separate");
  assert.equal(toMetadata({ ...form, demo: undefined }).metadata?.demo, undefined, "removing it removes it");
});
