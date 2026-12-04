import { parseSiteBundle, type SiteBundle } from "./site.ts";
import { parseTheme, type Theme } from "./theme.ts";

// Presentation = how the content is shown: theme tokens, site (routes, chrome) and pages. Comes from config/ or from the
// dashboard (published documents in the snapshot); both are validated here before anything renders.

export type Presentation = { readonly theme: unknown; readonly site: unknown; readonly pages: Readonly<Record<string, unknown>> };

export function parsePresentation(input: unknown, knownTypes?: ReadonlySet<string>, source = "presentation"): { theme: Theme; bundle: SiteBundle } {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error(`${source}: must be an object with theme, site and pages`);
  const { theme, site, pages, ...rest } = input as Record<string, unknown>;
  if (Object.keys(rest).length) throw new Error(`${source}: unsupported field ${Object.keys(rest)[0]}`);
  if (!pages || typeof pages !== "object" || Array.isArray(pages)) throw new Error(`${source}.pages: must be an object of pages by id`);
  try {
    return { theme: parseTheme(theme), bundle: parseSiteBundle({ site, pages: pages as Record<string, unknown> }, knownTypes) };
  } catch (error) {
    throw new Error(`${source}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
