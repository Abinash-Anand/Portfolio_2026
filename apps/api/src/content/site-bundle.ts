import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { validateSiteBundleDocuments, type SiteBundleDocuments } from "../../../../src/app/application/siteBundleContract.ts";

/** The checked-in bundle is the seed until an owner publishes its API documents. */
function readRepositoryBundle(): SiteBundleDocuments {
  const configDir = [resolve(process.cwd(), "config"), resolve(process.cwd(), "../../config"), resolve(process.cwd(), "../config")]
    .find((candidate) => existsSync(resolve(candidate, "theme.json")) && existsSync(resolve(candidate, "site.json")));
  if (!configDir) throw new Error("could not find config/theme.json and config/site.json for the API bundle defaults");
  const pagesDir = resolve(configDir, "pages");
  const pages = Object.fromEntries(readdirSync(pagesDir).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), JSON.parse(readFileSync(resolve(pagesDir, name), "utf8"))]));
  return validateSiteBundleDocuments({
    theme: JSON.parse(readFileSync(resolve(configDir, "theme.json"), "utf8")),
    site: JSON.parse(readFileSync(resolve(configDir, "site.json"), "utf8")),
    pages,
  }, "repository bundle");
}

export const defaultSiteBundle = readRepositoryBundle();

export type BundleDocumentKey = "theme" | "site" | `pages:${string}`;

export function parseBundleDocumentKey(key: string): BundleDocumentKey {
  if (key === "theme" || key === "site") return key;
  const match = /^pages:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(key);
  if (match) return key as BundleDocumentKey;
  throw new Error("document key must be theme, site, or pages:<page-id>");
}

export function bundleDocumentStorageKey(key: BundleDocumentKey): string {
  return `@bundle:${key}`;
}

export function defaultBundleDocument(key: BundleDocumentKey): unknown | null {
  if (key === "theme" || key === "site") return defaultSiteBundle[key];
  return defaultSiteBundle.pages[key.slice("pages:".length)] ?? null;
}

export function cloneDefaultSiteBundle(): SiteBundleDocuments {
  return structuredClone(defaultSiteBundle);
}
