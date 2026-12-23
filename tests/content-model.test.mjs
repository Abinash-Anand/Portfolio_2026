import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
import { normalizePortfolio } from "../src/app/application/normalizePortfolio.ts";
import { suggestDisciplines, upgradeTechnologies, completeContentModel } from "../src/app/application/upgradeContent.ts";

// Content model v2, part 2 (lowLevelArchitecture.md §20): disciplines, project tags, technology uses, evidence.

const root = resolve(import.meta.dirname, "..");
const read = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const document = read("portfolio.json");
const broken = (change) => { const copy = structuredClone(document); change(copy); return () => validatePortfolioDocument(copy); };

test("discipline references resolve; project references may point at hidden or deleted projects without breaking anything", () => {
  assert.throws(broken((d) => { d.projects[0].metadata.disciplines = ["astrology"]; }), /projects\[0\]\.metadata\.disciplines\[0\]: unknown discipline astrology/);
  assert.throws(broken((d) => { d.experience[0].disciplines = ["nope"]; }), /experience\[0\]\.disciplines\[0\]: unknown discipline nope/);
  assert.throws(broken((d) => { d.projects[0].metadata.highlights = [{ text: "x", evidence: "verified", discipline: "nope" }]; }), /highlights\[0\]\.discipline: unknown discipline nope/);
  const ghost = structuredClone(document);
  ghost.technologies[0].items[0].usedIn = [{ project: "ghost" }, { label: "Somewhere" }];
  ghost.projects.find((project) => project.slug === "founderx").metadata.hidden = true;
  const view = normalizePortfolio(validatePortfolioDocument(ghost));
  assert.equal(view.technologies[0].items[0].usedIn, "Somewhere", "a deleted project is left out");
  assert.ok(!view.technologies.some((group) => group.items.some((item) => item.usedIn.includes("FounderX"))), "a hidden project is never named");
  assert.throws(broken((d) => { d.technologies[0].items[0].usedIn = []; }), /must name at least one project or place/);
  assert.throws(broken((d) => { d.disciplines.push({ ...d.disciplines[0] }); }), /disciplines: must contain unique identities/);
  assert.throws(broken((d) => { d.projects[0].metadata.highlights = [{ text: "x", evidence: "certified" }]; }), /highlights\[0\]/);
  assert.throws(broken((d) => { delete d.labels.evidence; }), /labels\.evidence/);
});

test("technology uses render project titles (never stale text) and free-text places as written", () => {
  // Every project shown, so the check covers all of them whatever the owner hides today.
  const document = structuredClone(read("portfolio.json"));
  for (const project of document.projects) delete project.metadata.hidden;
  const view = normalizePortfolio(validatePortfolioDocument(document));
  const titles = Object.fromEntries(document.projects.map((project) => [project.slug, project.metadata.title]));
  for (const [groupIndex, group] of document.technologies.entries()) {
    for (const [itemIndex, item] of group.items.entries()) {
      const rendered = view.technologies[groupIndex].items[itemIndex];
      assert.equal(rendered.usedIn, item.usedIn.map((use) => use.project ? titles[use.project] : use.label).join(" · "));
      assert.deepEqual(rendered.projects, item.usedIn.filter((use) => use.project).map((use) => use.project));
    }
  }
  const renamed = structuredClone(document);
  renamed.projects.find((project) => project.slug === "synthgraph").metadata.title = "Renamed Graph";
  assert.ok(normalizePortfolio(validatePortfolioDocument(renamed)).technologies.some((group) => group.items.some((item) => item.usedIn.includes("Renamed Graph"))), "a renamed project is renamed everywhere");
});

test("highlights may carry evidence and a discipline; the page still shows plain text", () => {
  const copy = structuredClone(document);
  const project = copy.projects.find((item) => item.metadata.highlights?.length);
  project.metadata.highlights[0] = { text: project.metadata.highlights[0], evidence: "verified", discipline: "testing" };
  const view = normalizePortfolio(validatePortfolioDocument(copy)).projects.find((item) => item.metadata.slug === project.slug);
  assert.equal(view.metadata.highlights[0], project.metadata.highlights[0].text);
  assert.deepEqual(view.metadata.evidence[0], { text: project.metadata.highlights[0].text, evidence: "verified", discipline: "testing" });
  assert.deepEqual(view.metadata.evidence[1], { text: project.metadata.highlights[1] });
});

test("projects may carry an outcome and a structured headline result", () => {
  const project = structuredClone(document.projects.find((item) => item.slug === "synthgraph"));
  const view = normalizePortfolio(validatePortfolioDocument({ ...document, projects: [project], results: document.results.filter((item) => item.source.kind === "project" && item.source.id === project.slug) })).projects[0];
  assert.equal(view.metadata.outcome, project.metadata.outcome);
  assert.deepEqual(view.metadata.result, project.metadata.result);
  for (const result of [{ value: "", label: "automated tests" }, { value: "230+", label: "" }, { value: "230+", extra: "tests" }]) {
    const invalid = structuredClone(document);
    invalid.projects.find((item) => item.slug === "synthgraph").metadata.result = result;
    assert.throws(() => validatePortfolioDocument(invalid), /projects\[0\]\.metadata\.result/);
  }
});

test("projects carry architecture tiers, layer chapters and principles; tier components must point at real layers", () => {
  const parsed = validatePortfolioDocument(document);
  const synthgraph = normalizePortfolio(parsed).projects.find((item) => item.metadata.slug === "synthgraph").metadata;
  assert.deepEqual(synthgraph.tiers.map((tier) => tier.name), ["Presentation", "Application", "Data", "Delivery"]);
  assert.ok(synthgraph.layers.some((layer) => layer.id === "backend" && layer.title === "NestJS modular monolith"));
  for (const tier of synthgraph.tiers) for (const component of tier.components) if (component.layer) assert.ok(synthgraph.layers.some((layer) => layer.id === component.layer), component.layer);
  assert.throws(broken((copy) => { copy.projects[0].metadata.tiers[0].components[0].layer = "missing"; }), /tiers\.0\.components\.0\.layer|unknown layer missing/);
  assert.throws(broken((copy) => { copy.projects[0].metadata.layers[1].id = copy.projects[0].metadata.layers[0].id; }), /layers/);
  assert.throws(broken((copy) => { copy.projects[0].metadata.tiers[0].components = []; }), /tiers/);
  assert.throws(broken((copy) => { copy.projects[0].metadata.principles = [{ statement: "Change additively", where: "API" }]; }), /principles/);
  const withPrinciple = structuredClone(document);
  withPrinciple.projects[0].metadata.principles = [{ statement: "Change additively", where: "API", evidence: "New fields are added beside old ones." }];
  assert.equal(normalizePortfolio(validatePortfolioDocument(withPrinciple)).projects[0].metadata.principles[0].where, "API");
});

test("media references need alt text and either an uploaded WebP or a src, never both", async () => {
  const { MediaRefSchema } = await import("../src/schema/content.ts");
  const asset = { id: "7a1c1a52-9a43-4c6c-9a4b-2f0f5f0f5f0f", filename: "demo-1a2b3c4d.webp", sha256: "a".repeat(64), size: 10 };
  const ok = (value) => MediaRefSchema.safeParse(value).success;
  assert.ok(ok({ kind: "image", src: "/images/portrait.jpg", alt: "Portrait", width: 800, height: 1000 }));
  assert.ok(ok({ kind: "image", asset, alt: "Demo", width: 1600, height: 900 }));
  assert.equal(ok({ kind: "image", src: "/images/portrait.jpg", alt: "", width: 800, height: 1000 }), false, "alt is required");
  assert.equal(ok({ kind: "image", asset, src: "/images/portrait.jpg", alt: "Demo", width: 1600, height: 900 }), false, "not both");
  assert.equal(ok({ kind: "image", alt: "Demo", width: 1600, height: 900 }), false, "one of them");
  assert.equal(ok({ kind: "image", asset: { ...asset, filename: "cv.pdf" }, alt: "Demo", width: 1600, height: 900 }), false, "an uploaded image is WebP");
  assert.ok(ok({ kind: "video", src: "https://media.example.dev/video/abc.mp4", poster: "https://media.example.dev/poster/abc.webp", alt: "The demo", width: 1280, height: 720 }));
  assert.equal(ok({ kind: "video", src: "https://media.example.dev/video/abc.mp4", alt: "The demo", width: 1280, height: 720 }), false, "a video needs a poster");
});

test("events may describe the challenge and their moments in order", async () => {
  const { EventSchema } = await import("../src/schema/content.ts");
  const event = { slug: "hack-days", kind: "hackathon", title: "Hack Days", start: "2026-05-10", links: [], challenge: ["Make open data useful."], moments: [{ when: "Fri 18:00", title: "Kickoff", text: "Teams formed." }] };
  assert.ok(EventSchema.safeParse(event).success);
  assert.equal(EventSchema.safeParse({ ...event, moments: [{ when: "", title: "Kickoff", text: "Teams formed." }] }).success, false);
  assert.equal(EventSchema.safeParse({ ...event, moments: [{ when: "Fri", title: "Kickoff" }] }).success, false);
});

test("the top-level results list resolves project and role sources, and defaults for older documents", () => {
  const parsed = validatePortfolioDocument(document);
  assert.equal(parsed.results.length, 10);
  assert.ok(parsed.results.some((item) => item.source.kind === "project" && item.source.id === "synthgraph"));
  assert.ok(parsed.results.some((item) => item.source.kind === "experience" && item.source.id === "letstream"));
  assert.deepEqual(completeContentModel({ ...document, results: undefined }).results, [], "older documents upgrade with an empty results list");
  assert.throws(broken((copy) => { copy.results[0].source = { kind: "project", id: "missing-project" }; }), /results\[0\]\.source\.id: unknown project missing-project/);
  assert.throws(broken((copy) => { copy.results[0].source = { kind: "experience", id: "missing-role" }; }), /results\[0\]\.source\.id: unknown experience missing-role/);
});

test("the upgrade tags projects from their own content and keeps non-project places as text", () => {
  assert.deepEqual(suggestDisciplines({ stack: ["Angular", "Docker"], highlights: ["300 automated tests"] }), ["frontend", "testing", "devops"]);
  assert.deepEqual(suggestDisciplines({}), []);
  const projects = [{ slug: "founderx", metadata: { title: "FounderX" } }];
  assert.deepEqual(upgradeTechnologies([{ label: "x", items: [{ name: "React", usedIn: "Founder X · Letstream" }] }], projects), [{ label: "x", items: [{ name: "React", usedIn: [{ project: "founderx" }, { label: "Letstream" }] }] }]);
  assert.equal(completeContentModel(document), document, "a complete document is returned unchanged");
});

test("events: validated, shown newest first, and never linked to a project the site does not show", () => {
  const fixture = read("fixtures/portfolio.fixture.json");
  const view = normalizePortfolio(validatePortfolioDocument(fixture));
  assert.deepEqual(view.events.map((event) => event.slug), [...fixture.events].sort((a, b) => (a.start < b.start ? 1 : -1)).map((event) => event.slug));
  const linked = fixture.events.find((event) => event.project);
  assert.equal(view.events.find((event) => event.slug === linked.slug).project, linked.project);
  const hidden = structuredClone(fixture);
  hidden.projects.find((project) => project.slug === linked.project).metadata.hidden = true;
  assert.equal(normalizePortfolio(validatePortfolioDocument(hidden)).events.find((event) => event.slug === linked.slug).project, undefined);
  const broken = (change) => { const copy = structuredClone(fixture); change(copy.events[0]); return () => validatePortfolioDocument(copy); };
  assert.throws(broken((event) => { event.start = "2025-02-30"; }), /events\[0\]\.start: must be a real calendar date/);
  assert.throws(broken((event) => { event.end = "2020-01-01"; }), /events\[0\]\.end: must not end before it starts/);
  assert.throws(broken((event) => { event.kind = "party"; }), /events\[0\]\.kind/);
  assert.throws(broken((event) => { event.links = [{ label: "x", href: "http://insecure.example" }]; }), /events\[0\]\.links\[0\]\.href/);
  assert.throws(broken((event) => { event.disciplines = ["nope"]; }), /events\[0\]\.disciplines\[0\]: unknown discipline nope/);
  assert.throws(() => { const copy = structuredClone(fixture); copy.events.push({ ...copy.events[0] }); validatePortfolioDocument(copy); }, /events: must contain unique identities/);
  assert.deepEqual(normalizePortfolio(validatePortfolioDocument(read("portfolio.json"))).events, [], "no events yet on the real site");
});
