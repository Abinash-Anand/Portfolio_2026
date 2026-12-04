import { parseSiteBundle, type SiteBundle } from "../../schema/site.ts";
import { parseTheme, type Theme } from "../../schema/theme.ts";
import { registeredTypes } from "../../registry/componentTypes.ts";

export type SiteBundleDocuments = {
  readonly theme: Theme;
  readonly site: SiteBundle["site"];
  readonly pages: SiteBundle["pages"];
};

/** Validates the shared bundle, including route/page references and registered node types. */
export function validateSiteBundleDocuments(value: unknown, source = "site bundle"): SiteBundleDocuments {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid ${source}: expected an object`);
  const raw = value as Record<string, unknown>;
  const theme = parseTheme(raw.theme);
  if (!raw.pages || typeof raw.pages !== "object" || Array.isArray(raw.pages)) throw new Error(`Invalid ${source}.pages: expected an object`);
  const bundle = parseSiteBundle({ site: raw.site, pages: raw.pages as Record<string, unknown> }, registeredTypes);
  return { theme, ...bundle };
}
