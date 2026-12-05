// Build step: write the validated snapshot the app renders (src/app/generated/portfolio.json).
// PORTFOLIO_SOURCE selects where production content comes from:
//   repository (default) — this repository's portfolio.json; no network, no token
//   api                  — the dashboard's latest published snapshot (PORTFOLIO_API_URL + PORTFOLIO_BUILD_TOKEN),
//                          hash-verified; the build fails rather than deploy anything unverified
//   shadow               — read both, fail on any difference in the rendered portfolio, deploy from the repository
// `--fixture` writes the development fixture instead (CI and local checks only).
import { createHash } from "node:crypto";
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { PortfolioDocument } from "../src/app/domain/portfolioData.ts";
import { validateGeneratedPortfolio, validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
import { canonicalJson, snapshotHash } from "../src/app/application/canonicalJson.ts";
import { mediaAssets } from "../src/app/application/mediaAssets.ts";
import { upgradePortfolioDocument } from "../src/app/application/upgradeContent.ts";
import { withDefaults } from "../src/app/application/withDefaults.ts";
export { mediaAssets };
import { configPresentation } from "../config/presentation.ts";
import { parsePresentation, type Presentation } from "../src/schema/presentation.ts";
import { registeredTypeNames } from "../src/registry/registeredTypes.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
export const generatedPath = resolve(root, "src/app/generated/portfolio.json");
export const presentationPath = resolve(root, "src/app/generated/presentation.json");
const knownTypes = new Set(registeredTypeNames);

const reservedHost = /(^|\.)example\.(com|org|net)$|\.(invalid|test|example|localhost)$|^localhost$/i;
/** Production must never publish placeholder identity, even if someone flips `fixture` to false. */
export function assertNoPlaceholderIdentity(document: PortfolioDocument, path: string): void {
  const hosts: [string, string][] = [["contact.email", document.contact.email.split("@")[1] ?? ""], ...document.contact.socials.map((link, index): [string, string] => [`contact.socials[${index}]`, new URL(link.href).hostname])];
  if (document.contact.calendly) hosts.push(["contact.calendly", new URL(document.contact.calendly).hostname]);
  for (const [field, host] of hosts) if (reservedHost.test(host)) throw new Error(`${path}: ${field} uses a reserved placeholder host; production cannot publish placeholder identity`);
}

/** Validates the source document for its mode and returns the snapshot to write. Pure apart from the resume check. */
export async function contentSnapshot(raw: string, mode: "repository" | "fixture", source: string, publicDir = resolve(root, "public")) {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error(`${source}: malformed JSON`); }
  const document = validatePortfolioDocument(parsed, source);
  if (mode === "fixture" && !document.fixture) throw new Error(`${source}: fixture mode requires fixture=true`);
  if (mode === "repository") {
    if (document.fixture) throw new Error(`${source}: fixture=true content cannot be published`);
    assertNoPlaceholderIdentity(document, source);
  }
  const resume = document.resume;
  if (resume && "asset" in resume) throw new Error(`${source}: resume.asset (an uploaded file) is only available when building from the dashboard (PORTFOLIO_SOURCE=api)`);
  if (mediaAssets(document).length) throw new Error(`${source}: uploaded images are only available when building from the dashboard (PORTFOLIO_SOURCE=api); use a src path or URL here`);
  if (resume?.href.startsWith("/")) {
    await access(resolve(publicDir, `.${resume.href}`)).catch(() => { throw new Error(`${source}: resume.href ${resume.href} does not exist in public/`); });
  }
  return {schemaVersion: 1 as const, source: {mode}, document};
}

/**
 * The presentation a build renders. Only what the owner customised in the dashboard comes from the snapshot; every other
 * document is this release's config/ (a snapshot stores copies of config/ as it was at publish time, and those must
 * not hold back a new release's layout). A snapshot from before `customized` existed keeps only its theme, as the owner
 * may have changed colours. A published theme gets every token it lacks from config/ (stored values win).
 */
export function presentationFor(published: Presentation | undefined, defaults: Presentation = configPresentation): Presentation {
  if (!published) return defaults;
  const customized = new Set(published.customized ?? ["theme"]);
  const pages = { ...defaults.pages };
  for (const [id, page] of Object.entries(published.pages)) if (customized.has(`page:${id}`)) pages[id] = page;
  return {
    theme: customized.has("theme") ? withDefaults(defaults.theme, published.theme) : defaults.theme,
    site: customized.has("site") ? published.site : defaults.site,
    pages,
  };
}

async function atomicWrite(path: string, data: string): Promise<void> {
  await mkdir(dirname(path), {recursive: true});
  const temporaryPath = `${path}.${process.pid}.tmp`;
  try { await writeFile(temporaryPath, data); await rename(temporaryPath, path); }
  finally { await rm(temporaryPath, {force: true}); }
}

type Env = Readonly<Record<string, string | undefined>>;
type Snapshot = Awaited<ReturnType<typeof contentSnapshot>> | { schemaVersion: 1; source: { mode: "api"; hash: string; publishedAt: string; jobId: string }; document: PortfolioDocument; presentation?: Presentation };

/** The dashboard's published snapshot. Retries cover a sleeping free-tier API; the hash proves the body is intact. */
export async function apiSnapshot(env: Env, request: typeof fetch = fetch, delays: readonly number[] = [0, 5_000, 15_000, 30_000, 60_000]) {
  const base = env.PORTFOLIO_API_URL?.trim().replace(/\/+$/, "");
  const token = env.PORTFOLIO_BUILD_TOKEN?.trim();
  if (!base || !token) throw new Error("PORTFOLIO_SOURCE=api needs PORTFOLIO_API_URL and PORTFOLIO_BUILD_TOKEN");
  if (!base.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(base)) throw new Error("PORTFOLIO_API_URL must be https");
  let lastError = "no attempt";
  for (const delay of delays) {
    if (delay) await new Promise((done) => setTimeout(done, delay));
    try {
      const response = await request(`${base}/public/snapshot`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
      if (response.status === 401 || response.status === 404) throw Object.assign(new Error(response.status === 401 ? "the API rejected PORTFOLIO_BUILD_TOKEN" : "nothing has been published from the dashboard yet"), { fatal: true });
      if (!response.ok) { lastError = `API responded ${response.status}`; continue; }
      const body = (await response.json()) as { source?: { mode?: string; hash?: string }; document?: unknown; presentation?: unknown };
      if (body.source?.mode !== "api") throw Object.assign(new Error("the API did not return an api snapshot"), { fatal: true });
      // The hash covers the snapshot exactly as published; it is checked before anything is filled in.
      const hash = snapshotHash(body.document, body.presentation, (text) => createHash("sha256").update(text).digest("hex"));
      if (hash !== body.source.hash || response.headers.get("etag") !== `"${hash}"`) throw Object.assign(new Error("snapshot hash mismatch; refusing to build from it"), { fatal: true });
      // A snapshot published before a newer release lacks that release's new labels and lists. Fill in their defaults,
      // exactly as the dashboard's import does, so a deploy never depends on publishing again first. Owner values win.
      const upgraded = { ...body, document: upgradePortfolioDocument(body.document) };
      let document: PortfolioDocument;
      try {
        ({ document } = validateGeneratedPortfolio(upgraded));
        if (body.presentation !== undefined) parsePresentation(body.presentation, knownTypes, "API snapshot presentation");
      } catch (error) {
        // Invalid content does not fix itself on a retry: fail at once with the reason.
        throw Object.assign(new Error(`the published snapshot is invalid (${error instanceof Error ? error.message : String(error)}); publish again from the dashboard`), { fatal: true });
      }
      if (document.fixture) throw Object.assign(new Error("the API snapshot is fixture content"), { fatal: true });
      assertNoPlaceholderIdentity(document, "API snapshot");
      return upgraded as Snapshot;
    } catch (error) {
      if ((error as { fatal?: boolean }).fatal) throw error;
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`could not read the published snapshot (${lastError})`);
}

/** Downloads the uploaded CV the snapshot links into public/files/, verifying its size and sha256. */
export async function downloadResumeAsset(snapshot: Snapshot, env: Env, request: typeof fetch = fetch, filesDir = resolve(root, "public/files")): Promise<void> {
  await rm(filesDir, { recursive: true, force: true });
  const resume = snapshot.document.resume;
  if (!resume || !("asset" in resume)) return;
  const base = env.PORTFOLIO_API_URL!.trim().replace(/\/+$/, "");
  const response = await request(`${base}/public/assets/${resume.asset.id}`, { headers: { authorization: `Bearer ${env.PORTFOLIO_BUILD_TOKEN!.trim()}` }, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`could not download the CV file (API responded ${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== resume.asset.size || createHash("sha256").update(bytes).digest("hex") !== resume.asset.sha256) throw new Error("the CV file does not match its published hash; refusing to build");
  await mkdir(filesDir, { recursive: true });
  await writeFile(resolve(filesDir, resume.asset.filename), bytes);
}

/** Downloads every uploaded image the snapshot shows into public/media/, verifying size and sha256. */
export async function downloadMediaAssets(snapshot: Snapshot, env: Env, request: typeof fetch = fetch, mediaDir = resolve(root, "public/media")): Promise<void> {
  await rm(mediaDir, { recursive: true, force: true });
  const assets = mediaAssets(snapshot.document);
  if (!assets.length) return;
  const base = env.PORTFOLIO_API_URL!.trim().replace(/\/+$/, "");
  await mkdir(mediaDir, { recursive: true });
  for (const asset of assets) {
    const response = await request(`${base}/public/assets/${asset.id}`, { headers: { authorization: `Bearer ${env.PORTFOLIO_BUILD_TOKEN!.trim()}` }, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`could not download the image ${asset.filename} (API responded ${response.status})`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length !== asset.size || createHash("sha256").update(bytes).digest("hex") !== asset.sha256) throw new Error(`the image ${asset.filename} does not match its published hash; refusing to build`);
    await writeFile(resolve(mediaDir, asset.filename), bytes);
  }
}

/** First path at which two rendered portfolios differ, or null when they are identical. */
export function firstDifference(left: unknown, right: unknown, path = "portfolio"): string | null {
  if (canonicalJson(left) === canonicalJson(right)) return null;
  if (left && right && typeof left === "object" && typeof right === "object") {
    for (const key of [...new Set([...Object.keys(left), ...Object.keys(right)])].sort()) {
      const difference = firstDifference((left as Record<string, unknown>)[key], (right as Record<string, unknown>)[key], `${path}.${key}`);
      if (difference) return difference;
    }
  }
  return path;
}

const rendered = (document: unknown) => JSON.parse(JSON.stringify(createPortfolioRepository(document).getPortfolio(), (key, value) => (key === "order" ? undefined : value)));

export async function main(argv: readonly string[], env: Env = process.env, request: typeof fetch = fetch): Promise<void> {
  const fixture = argv.includes("--fixture");
  const mode = fixture ? "fixture" : (env.PORTFOLIO_SOURCE?.trim() || "repository");
  if (!["fixture", "repository", "api", "shadow"].includes(mode)) throw new Error("PORTFOLIO_SOURCE must be repository, api or shadow");
  let snapshot: Snapshot;
  if (mode === "api") {
    snapshot = await apiSnapshot(env, request);
    await downloadResumeAsset(snapshot, env, request);
    await downloadMediaAssets(snapshot, env, request);
  } else {
    const source = fixture ? "fixtures/portfolio.fixture.json" : "portfolio.json";
    snapshot = await contentSnapshot(await readFile(resolve(root, source), "utf8"), fixture ? "fixture" : "repository", source);
    if (mode === "shadow") {
      const fromApi = await apiSnapshot(env, request);
      const difference = firstDifference(rendered(snapshot.document), rendered(fromApi.document));
      if (difference) throw new Error(`shadow build: the dashboard's published content differs from portfolio.json at ${difference}`);
      const fromApiPresentation = (fromApi as { presentation?: Presentation }).presentation;
      const presentationDifference = fromApiPresentation && firstDifference(configPresentation, fromApiPresentation, "presentation");
      if (presentationDifference) throw new Error(`shadow build: the dashboard's published presentation differs from config/ at ${presentationDifference}`);
      console.log(`shadow build: dashboard snapshot ${(fromApi.source as { hash: string }).hash.slice(0, 12)} matches portfolio.json`);
    }
  }
  // Presentation: the dashboard's published documents in api mode (config/ for snapshots published before they existed).
  const published = mode === "api" ? (snapshot as { presentation?: Presentation }).presentation : undefined;
  const presentation = presentationFor(published);
  parsePresentation(presentation, knownTypes, published ? "API snapshot presentation" : "config/");
  const { presentation: _presentation, ...content } = snapshot as Snapshot & { presentation?: Presentation };
  await atomicWrite(generatedPath, `${JSON.stringify(content, null, 2)}\n`);
  await atomicWrite(presentationPath, `${JSON.stringify(presentation, null, 2)}\n`);
  const projects = createPortfolioRepository(snapshot.document).getPortfolio().projects;
  if (fixture) console.warn("FIXTURE CONTENT: local verification only; not production content");
  const origin = mode === "api" ? `dashboard snapshot ${(snapshot.source as { hash: string }).hash.slice(0, 12)}` : fixture ? "fixtures/portfolio.fixture.json" : "portfolio.json";
  console.log(`content (${mode}): ${origin} → src/app/generated/portfolio.json (${projects.length} visible projects: ${projects.map((project) => project.metadata.slug).join(", ") || "none"})`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error: unknown) => { console.error(`content build failed: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; });
}
