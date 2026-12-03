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
import { canonicalJson } from "../src/app/application/canonicalJson.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
export const generatedPath = resolve(root, "src/app/generated/portfolio.json");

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
  if (document.resume?.href.startsWith("/")) {
    await access(resolve(publicDir, `.${document.resume.href}`)).catch(() => { throw new Error(`${source}: resume.href ${document.resume!.href} does not exist in public/`); });
  }
  return {schemaVersion: 1 as const, source: {mode}, document};
}

async function atomicWrite(path: string, data: string): Promise<void> {
  await mkdir(dirname(path), {recursive: true});
  const temporaryPath = `${path}.${process.pid}.tmp`;
  try { await writeFile(temporaryPath, data); await rename(temporaryPath, path); }
  finally { await rm(temporaryPath, {force: true}); }
}

type Env = Readonly<Record<string, string | undefined>>;
type Snapshot = Awaited<ReturnType<typeof contentSnapshot>> | { schemaVersion: 1; source: { mode: "api"; hash: string; publishedAt: string; jobId: string }; document: PortfolioDocument };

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
      const body = (await response.json()) as { source?: { mode?: string; hash?: string }; document?: unknown };
      const { document } = validateGeneratedPortfolio(body);
      if (body.source?.mode !== "api") throw Object.assign(new Error("the API did not return an api snapshot"), { fatal: true });
      const hash = createHash("sha256").update(canonicalJson(body.document)).digest("hex");
      if (hash !== body.source.hash || response.headers.get("etag") !== `"${hash}"`) throw Object.assign(new Error("snapshot hash mismatch; refusing to build from it"), { fatal: true });
      if (document.fixture) throw Object.assign(new Error("the API snapshot is fixture content"), { fatal: true });
      assertNoPlaceholderIdentity(document, "API snapshot");
      return body as Snapshot;
    } catch (error) {
      if ((error as { fatal?: boolean }).fatal) throw error;
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`could not read the published snapshot (${lastError})`);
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
  } else {
    const source = fixture ? "fixtures/portfolio.fixture.json" : "portfolio.json";
    snapshot = await contentSnapshot(await readFile(resolve(root, source), "utf8"), fixture ? "fixture" : "repository", source);
    if (mode === "shadow") {
      const fromApi = await apiSnapshot(env, request);
      const difference = firstDifference(rendered(snapshot.document), rendered(fromApi.document));
      if (difference) throw new Error(`shadow build: the dashboard's published content differs from portfolio.json at ${difference}`);
      console.log(`shadow build: dashboard snapshot ${(fromApi.source as { hash: string }).hash.slice(0, 12)} matches portfolio.json`);
    }
  }
  await atomicWrite(generatedPath, `${JSON.stringify(snapshot, null, 2)}\n`);
  const projects = createPortfolioRepository(snapshot.document).getPortfolio().projects;
  if (fixture) console.warn("FIXTURE CONTENT: local verification only; not production content");
  const origin = mode === "api" ? `dashboard snapshot ${(snapshot.source as { hash: string }).hash.slice(0, 12)}` : fixture ? "fixtures/portfolio.fixture.json" : "portfolio.json";
  console.log(`content (${mode}): ${origin} → src/app/generated/portfolio.json (${projects.length} visible projects: ${projects.map((project) => project.metadata.slug).join(", ") || "none"})`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error: unknown) => { console.error(`content build failed: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; });
}
