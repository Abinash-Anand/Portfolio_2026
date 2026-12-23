import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadApp } from "./helpers/app.mjs";
import { validatePortfolioDocument, validateGeneratedPortfolio } from "../src/app/application/portfolioContract.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { noAnalytics } from "../src/app/application/AnalyticsPort.ts";
import { apiSnapshot, contentSnapshot, downloadMediaAssets, downloadResumeAsset, firstDifference, presentationFor } from "../scripts/build-content.ts";
import { canonicalJson } from "../src/app/application/canonicalJson.ts";
import { createHash } from "node:crypto";
import * as projectRoute from "../src/projectRoute.ts";

// Content pipeline: the site's production content is this repository's portfolio.json, validated at build time into
// src/app/generated/portfolio.json. No network source, no token. Offline and deterministic.

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const fixture = JSON.parse(read("fixtures/portfolio.fixture.json"));
const realDocumentText = read("portfolio.json");
const realDocument = JSON.parse(realDocumentText);
const storeFor = (document) => new PortfolioStore(createPortfolioRepository(document));

function productionDocument() {
  const document = structuredClone(fixture);
  document.fixture = false;
  document.results = [];
  document.contact = {...document.contact, email: "owner@synthetic-owner.dev", calendly: "https://calendly.com/synthetic-owner/15min", socials: [{label: "Social", href: "https://social.synthetic-owner.dev/profile"}]};
  return document;
}

const { App } = loadApp(storeFor(fixture));
const render = (store) => renderToStaticMarkup(React.createElement(App, {store}));

test("the checked-in portfolio.json is real, production-valid, placeholder-free and free of phone numbers", async () => {
  const document = validatePortfolioDocument(realDocument);
  assert.equal(document.fixture, false);
  assert.equal(document.contact.calendly, "https://calendly.com/abinashanandab/15min");
  for (const placeholder of [fixture.person.name, fixture.contact.email, "example.com", "example.invalid", "alex@"]) assert.ok(!realDocumentText.toLowerCase().includes(placeholder.toLowerCase()), placeholder);
  assert.ok(!/\+\d[\d\s().-]{8,}\d|\(\d{3}\)\s?\d{3}[-\s]\d{4}/.test(realDocumentText), "contains a phone-number-like sequence");
  const snapshot = await contentSnapshot(realDocumentText, "repository", "portfolio.json");
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.document)), realDocument);
  const shown = (slug) => !realDocument.projects.find((project) => project.slug === slug).metadata.hidden;
  assert.deepEqual(storeFor(realDocument).portfolio.projects.map((project) => project.metadata.slug), ["synthgraph", "parkrabbit", "eber-app", "founderx"].filter(shown), "projects in order; hidden ones left out");
});

test("production content rejects fixture content and placeholder identity; fixture mode requires fixture content", async () => {
  await assert.rejects(contentSnapshot(JSON.stringify(fixture), "repository", "doc"), /fixture=true content cannot be published/);
  await assert.rejects(contentSnapshot(JSON.stringify(productionDocument()), "fixture", "doc"), /fixture mode requires fixture=true/);
  assert.equal((await contentSnapshot(JSON.stringify(fixture), "fixture", "doc")).source.mode, "fixture");
  for (const [change, field] of [[(doc) => { doc.contact.email = "owner@example.com"; }, "contact.email"], [(doc) => { doc.contact.socials[0].href = "https://social.example.test/profile"; }, "contact.socials[0]"], [(doc) => { doc.contact.calendly = "https://calendly.localhost/x"; }, "contact.calendly"]]) {
    const document = productionDocument(); change(document);
    await assert.rejects(contentSnapshot(JSON.stringify(document), "repository", "doc"), (error) => error.message.includes(field) && /reserved placeholder host/.test(error.message));
  }
});

test("missing, malformed or outdated content fails clearly instead of falling back", async () => {
  await assert.rejects(contentSnapshot("{", "repository", "doc"), /malformed JSON/);
  const incomplete = productionDocument(); delete incomplete.person.name;
  await assert.rejects(contentSnapshot(JSON.stringify(incomplete), "repository", "doc"), /person\.name/);
  const legacy = productionDocument(); legacy.schemaVersion = 1;
  await assert.rejects(contentSnapshot(JSON.stringify(legacy), "repository", "doc"), /schemaVersion/);
  const withResume = productionDocument(); withResume.resume = {label: "CV", href: "/resume.pdf"};
  const publicDir = mkdtempSync(join(tmpdir(), "public-"));
  try {
    await assert.rejects(contentSnapshot(JSON.stringify(withResume), "repository", "doc", publicDir), /resume\.href \/resume\.pdf does not exist/);
    writeFileSync(join(publicDir, "resume.pdf"), "%PDF-1.7");
    assert.equal((await contentSnapshot(JSON.stringify(withResume), "repository", "doc", publicDir)).document.resume.href, "/resume.pdf");
  } finally { rmSync(publicDir, {recursive: true, force: true}); }
});

test("adding, removing, hiding and reordering projects needs only portfolio.json changes", () => {
  const document = productionDocument();
  const [first, second] = document.projects;
  first.metadata.order = 2; second.metadata.order = 1;
  document.projects = [first, second, {...structuredClone(first), slug: "added-project", metadata: {schemaVersion: 1, title: "added.title", order: 3}}];
  assert.deepEqual(storeFor(document).portfolio.projects.map((project) => project.metadata.slug), [second.slug, first.slug, "added-project"]);
  document.projects[2].metadata.hidden = true;
  assert.ok(!render(storeFor(document)).includes("added.title"));
  document.projects = [];
  assert.equal(storeFor(document).portfolio.projects.length, 0);
});

function walk(directory, visit) {
  for (const entry of readdirSync(directory, {withFileTypes: true})) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) walk(path, visit); else visit(path);
  }
}

test("no GitHub data source, token or network request remains anywhere in the build or the client", () => {
  for (const path of ["package.json", ".github/workflows/ci.yml", ".env.example", "vite.config.ts", "scripts/build-content.ts", "scripts/share-pages.ts"]) {
    assert.ok(!/PORTFOLIO_GH_TOKEN|sync-github|api\.github\.com|githubusercontent|pinnedItems/i.test(read(path)), `${path}: still references the GitHub data source`);
  }
  assert.ok(!existsSync(resolve(root, "scripts/sync-github.ts")) && !existsSync(resolve(root, "scripts/github-source.json")));
  const clientFiles = [resolve(root, "index.html")];
  walk(resolve(root, "src"), (path) => { if (!path.includes(resolve(root, "src/app/generated")) && /\.(ts|tsx|css)$/.test(path)) clientFiles.push(path); });
  for (const path of clientFiles) {
    const text = readFileSync(path, "utf8");
    assert.ok(!/\b[A-Z][A-Z0-9_]*_TOKEN\b/.test(text) && !/api\.github\.com|githubusercontent/i.test(text), `${path}: references a token variable or a GitHub API host`);
    assert.ok(!/process\.env/.test(text), `${path}: reads process.env in client code`);
  }
  for (const layer of ["src/App.tsx", "src/app/application", "src/app/domain", "src/engine", "src/blocks", "src/chrome", "src/primitives", "src/registry", "src/schema"]) {
    const paths = layer.endsWith(".tsx") ? [resolve(root, layer)] : readdirSync(resolve(root, layer)).map((name) => resolve(root, layer, name));
    for (const path of paths) assert.ok(!/\bfetch\s*\(|XMLHttpRequest|EventSource|new WebSocket|sendBeacon/.test(readFileSync(path, "utf8")), `${path}: performs a network request`);
  }
  const config = read("vite.config.ts");
  assert.ok(!/envPrefix|loadEnv|\bdefine\s*:/.test(config), "vite.config.ts must not widen client-exposed environment variables");
});

test("a built client bundle contains no token-shaped strings", { skip: !existsSync(resolve(root, "dist")) && "no dist/ build present" }, () => {
  walk(resolve(root, "dist"), (path) => {
    if (!/\.(js|css|html|json|map|txt)$/.test(path)) return;
    const text = readFileSync(path, "utf8");
    assert.ok(!/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-ant-[A-Za-z0-9_-]{20,})\b/.test(text), `${path}: token-shaped string in the client bundle`);
  });
});

test("rendering the content performs zero network requests", () => {
  const original = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error("the browser must not fetch"); };
  try { assert.ok(render(storeFor(realDocument)).includes("SynthGraph")); }
  finally { globalThis.fetch = original; }
  assert.equal(requests, 0);
});

// --- Dashboard API as the content source (PORTFOLIO_SOURCE=api / shadow) --------------------------------------------

function publishedResponse(document, {hash, status = 200} = {}) {
  const digest = hash ?? createHash("sha256").update(canonicalJson(document)).digest("hex");
  const body = {schemaVersion: 1, source: {mode: "api", hash: digest, publishedAt: "2026-12-03T00:00:00.000Z", jobId: "job-1"}, document};
  return new Response(JSON.stringify(body), {status, headers: {etag: `"${createHash("sha256").update(canonicalJson(document)).digest("hex")}"`, "content-type": "application/json"}});
}
const apiEnv = {PORTFOLIO_API_URL: "https://api.example-owner.dev/api", PORTFOLIO_BUILD_TOKEN: "t".repeat(40)};

test("api source: reads the published snapshot with the build token and verifies its hash", async () => {
  const calls = [];
  const snapshot = await apiSnapshot(apiEnv, async (url, init) => { calls.push({url, init}); return publishedResponse(realDocument); }, [0]);
  assert.equal(calls[0].url, "https://api.example-owner.dev/api/public/snapshot");
  assert.equal(calls[0].init.headers.authorization, `Bearer ${"t".repeat(40)}`);
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.document)), realDocument);
  await assert.rejects(apiSnapshot(apiEnv, async () => publishedResponse(realDocument, {hash: "0".repeat(64)}), [0]), /hash mismatch/);
  await assert.rejects(apiSnapshot(apiEnv, async () => new Response(null, {status: 401}), [0, 0]), /rejected PORTFOLIO_BUILD_TOKEN/);
  await assert.rejects(apiSnapshot(apiEnv, async () => publishedResponse(fixture), [0]), /fixture/);
  await assert.rejects(apiSnapshot({PORTFOLIO_API_URL: "http://api.example-owner.dev"}, fetch, [0]), /needs PORTFOLIO_API_URL and PORTFOLIO_BUILD_TOKEN/);
  await assert.rejects(apiSnapshot({...apiEnv, PORTFOLIO_API_URL: "http://api.example-owner.dev"}, fetch, [0]), /must be https/);
});

test("api source: a snapshot published before newer labels builds with their defaults; owner values are kept", async () => {
  // As published before the redesign: no preview-open label, no case-study or event labels, an edited Close label.
  const older = structuredClone(realDocument);
  delete older.labels.overlay.previewOpen;
  delete older.labels.caseStudy;
  delete older.labels.event;
  older.labels.overlay.close = "Schließen";
  const snapshot = await apiSnapshot(apiEnv, async () => publishedResponse(older), [0]);
  assert.equal(snapshot.document.labels.overlay.previewOpen, "Open");
  assert.equal(snapshot.document.labels.overlay.close, "Schließen", "an edited label is kept");
  assert.equal(snapshot.document.labels.caseStudy.contents, "Contents");
  assert.equal(snapshot.document.labels.event.moments, "Moments");
  assert.equal(snapshot.source.hash, createHash("sha256").update(canonicalJson(older)).digest("hex"), "the hash is of the snapshot as published");
  // Content that is wrong (not merely older) fails at once, without waiting through the retries, and says what to do.
  const broken = structuredClone(realDocument);
  broken.labels.overlay.previewOpen = "";
  let attempts = 0;
  await assert.rejects(apiSnapshot(apiEnv, async () => { attempts++; return publishedResponse(broken); }, [0, 0, 0]), /published snapshot is invalid .*previewOpen.*publish again from the dashboard/);
  assert.equal(attempts, 1);
});

test("api source: retries while the API wakes up, then gives up with the reason", async () => {
  let attempts = 0;
  const flaky = async () => (++attempts < 3 ? new Response(null, {status: 503}) : publishedResponse(realDocument));
  await apiSnapshot(apiEnv, flaky, [0, 0, 0]);
  assert.equal(attempts, 3);
  await assert.rejects(apiSnapshot(apiEnv, async () => { throw new TypeError("fetch failed"); }, [0, 0]), /could not read the published snapshot \(fetch failed\)/);
});

test("shadow comparison names the first differing field", () => {
  const edited = structuredClone(realDocument);
  edited.projects[1].metadata.summary = "changed";
  const rendered = (document) => JSON.parse(JSON.stringify(storeFor(document).portfolio));
  assert.equal(firstDifference(rendered(realDocument), rendered(realDocument)), null);
  assert.equal(firstDifference(rendered(realDocument), rendered(edited)), "portfolio.projects.1.metadata.description");
});

test("api source: uploaded images are downloaded into public/media once each, checked, and rendered from /media/", async () => {
  const {mkdtemp, readFile: read, readdir} = await import("node:fs/promises");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const dir = join(await mkdtemp(join(tmpdir(), "media-")), "media");
  const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBPVP8L");
  const asset = {id: "7a1c1a52-9a43-4c6c-9a4b-2f0f5f0f5f0f", filename: "demo-1a2b3c4d.webp", sha256: createHash("sha256").update(webp).digest("hex"), size: webp.length};
  const media = {kind: "image", asset, alt: "The demo", width: 1600, height: 900};
  const document = structuredClone(realDocument);
  document.projects[0].metadata.media = media;
  document.projects[1].metadata.media = media;
  const urls = [];
  await downloadMediaAssets({document}, apiEnv, async (url) => { urls.push(url); return new Response(webp); }, dir);
  assert.deepEqual(urls, [`https://api.example-owner.dev/api/public/assets/${asset.id}`], "one download per image, even when shown twice");
  assert.deepEqual(await read(join(dir, asset.filename)), webp);
  await assert.rejects(downloadMediaAssets({document}, apiEnv, async () => new Response("tampered"), dir), /does not match/);
  await downloadMediaAssets({document: realDocument}, apiEnv, fetch, dir);
  await assert.rejects(readdir(dir), "stale images are cleared");
  await assert.rejects(contentSnapshot(JSON.stringify(document), "repository", "portfolio.json"), /uploaded images are only available when building from the dashboard/);
  const {normalizePortfolio} = await import("../src/app/application/normalizePortfolio.ts");
  const {validatePortfolioDocument} = await import("../src/app/application/portfolioContract.ts");
  assert.equal(normalizePortfolio(validatePortfolioDocument(document)).projects[0].metadata.media.src, `/media/${asset.filename}`);
});

test("api source: the uploaded CV is downloaded into public/files and checked against its hash", async () => {
  const {mkdtemp, readFile: read, readdir} = await import("node:fs/promises");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const dir = join(await mkdtemp(join(tmpdir(), "cv-")), "files");
  const pdf = Buffer.from("%PDF-1.7 cv");
  const asset = {id: "6f1c1a52-9a43-4c6c-9a4b-2f0f5f0f5f0f", filename: "cv.pdf", sha256: createHash("sha256").update(pdf).digest("hex"), size: pdf.length};
  const snapshot = {document: {...realDocument, resume: {label: "CV", asset}}};
  const urls = [];
  await downloadResumeAsset(snapshot, apiEnv, async (url) => { urls.push(url); return new Response(pdf); }, dir);
  assert.equal(urls[0], `https://api.example-owner.dev/api/public/assets/${asset.id}`);
  assert.deepEqual(await read(join(dir, "cv.pdf")), pdf);
  await assert.rejects(downloadResumeAsset(snapshot, apiEnv, async () => new Response("tampered"), dir), /does not match/);
  await downloadResumeAsset({document: realDocument}, apiEnv, fetch, dir);
  await assert.rejects(readdir(dir), "stale files are cleared");
  await assert.rejects(contentSnapshot(JSON.stringify({...realDocument, resume: {label: "CV", asset}}), "repository", "portfolio.json"), /only available when building from the dashboard/);
});

test("a build uses the snapshot only for what the owner customised; older snapshots keep their theme (fixTaskList X.4)", () => {
  const defaults = { theme: { color: { ink: "#111", paper: "#fff" }, text: { "11": "11px", "detail-title": "clamp(48px,7vw,92px)" } }, site: { s: "release" }, pages: { home: { id: "home", v: "release" }, about: { id: "about", v: "release" } } };
  const stale = { site: { s: "old" }, pages: { home: { id: "home", v: "old" }, about: { id: "about", v: "owner" } } };
  const older = presentationFor({ ...stale, theme: { color: { ink: "#222" }, text: { "11": "12px" } } }, defaults);
  assert.deepEqual(older.theme, { color: { ink: "#222", paper: "#fff" }, text: { "11": "12px", "detail-title": "clamp(48px,7vw,92px)" } }, "missing tokens filled, stored values win");
  assert.deepEqual([older.site, older.pages.home, older.pages.about], [defaults.site, defaults.pages.home, defaults.pages.about], "copies of an older config/ are replaced");
  const marked = presentationFor({ ...stale, theme: { color: { ink: "#333" } }, customized: ["page:about"] }, defaults);
  assert.deepEqual(marked.pages.about, stale.pages.about, "a customised page is kept");
  assert.deepEqual([marked.pages.home, marked.site, marked.theme], [defaults.pages.home, defaults.site, defaults.theme]);
  assert.equal(presentationFor(undefined, defaults), defaults);
});
