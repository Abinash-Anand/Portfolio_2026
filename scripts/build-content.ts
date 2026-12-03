// Build step: validate this repository's portfolio.json and write the snapshot the app renders.
// Production content lives in this repository until the private dashboard and its database replace it; there is no
// network source and no token. `--fixture` writes the development fixture instead (CI and local checks only).
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { PortfolioDocument } from "../src/app/domain/portfolioData.ts";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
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

export async function main(argv: readonly string[]): Promise<void> {
  const fixture = argv.includes("--fixture");
  const source = fixture ? "fixtures/portfolio.fixture.json" : "portfolio.json";
  const snapshot = await contentSnapshot(await readFile(resolve(root, source), "utf8"), fixture ? "fixture" : "repository", source);
  await atomicWrite(generatedPath, `${JSON.stringify(snapshot, null, 2)}\n`);
  const projects = createPortfolioRepository(snapshot.document).getPortfolio().projects;
  if (fixture) console.warn("FIXTURE CONTENT: local verification only; not production content");
  console.log(`content: ${source} → src/app/generated/portfolio.json (${projects.length} visible projects: ${projects.map((project) => project.metadata.slug).join(", ") || "none"})`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error: unknown) => { console.error(`content build failed: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; });
}
