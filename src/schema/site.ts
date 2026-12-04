import { z } from "zod";
import { NodeSchema, nodeId, type SchemaNode } from "./node.ts";

// config/site.json (routes, chrome, page metadata) and config/pages/<id>.json (one node tree per page).

const routePath = z.string().regex(/^\/(?:[a-z0-9-]+|:[a-z][a-zA-Z0-9]*)?(?:\/(?:[a-z0-9-]+|:[a-z][a-zA-Z0-9]*))*$/, "a path such as / or /projects/:slug");
/** Text with `{path}` placeholders, filled from the route's data (`{content.person.name}`, `{$params.project.metadata.title}`). */
const template = z.string().min(1);

export const RouteSchema = z
  .object({
    path: routePath,
    page: nodeId,
    title: template,
    /**
     * Each path parameter must resolve in a collection, e.g. `{ "slug": { "in": "content.projects", "key": "metadata.slug" } }`.
     * The match becomes `$params.<name>` (the raw value) and `$params.<as>` (the entity) when `as` is given.
     * A parameter that resolves to nothing sends the visitor to `fallback`.
     */
    params: z.record(z.string(), z.object({ in: z.string(), key: z.string(), as: z.string().optional() }).strict()).optional(),
    fallback: routePath.optional(),
    /** Prefix that also falls back (e.g. `/projects` and malformed `/projects/a/b`). */
    space: routePath.optional(),
    /** Share-card description template (task 3.3). */
    description: template.optional(),
    /**
     * An overlay route renders the page behind it: the page it was opened from in-app, else `fallback` (or "/").
     */
    overlay: z.boolean().optional(),
    /** The route exists only while this data path holds a value (e.g. `content.events`); otherwise it is not found. */
    visibleWhen: z.string().regex(/^content(?:\.[A-Za-z0-9_-]+)+$/).optional(),
  })
  .strict();

/** What any path outside every route renders. */
export const NotFoundSchema = z.object({ page: nodeId, title: template, description: template.optional() }).strict();

export const SiteSchema = z
  .object({
    version: z.literal(1),
    routes: z.array(RouteSchema).min(1),
    notFound: NotFoundSchema.optional(),
    chrome: z.object({ before: z.array(NodeSchema), after: z.array(NodeSchema) }).strict(),
    analytics: z.object({ scrollDepth: z.boolean() }).strict(),
  })
  .strict();

export const PageSchema = z
  .object({
    version: z.literal(1),
    id: nodeId,
    children: z.array(NodeSchema).min(1),
  })
  .strict();

export type Route = z.infer<typeof RouteSchema>;
export type Site = z.infer<typeof SiteSchema>;
export type Page = z.infer<typeof PageSchema>;
export type SiteBundle = { readonly site: Site; readonly pages: Readonly<Record<string, Page>> };

function fail(where: string, error: z.ZodError): never {
  const issue = error.issues[0]!;
  throw new Error(`Invalid ${where} at ${issue.path.join(".") || "(root)"}: ${issue.message}`);
}

function* walk(nodes: readonly SchemaNode[]): Generator<SchemaNode> {
  for (const node of nodes) {
    yield node;
    if (node.children) yield* walk(node.children);
  }
}

/**
 * Parses and cross-checks a site bundle: routes point at existing pages, node ids are unique within the site, and
 * (when `knownTypes` is given) every node type is registered. Throws with the exact location on the first problem.
 */
export function parseSiteBundle(input: { site: unknown; pages: Record<string, unknown> }, knownTypes?: ReadonlySet<string>): SiteBundle {
  const site = SiteSchema.safeParse(input.site);
  if (!site.success) fail("site", site.error);
  const pages: Record<string, Page> = {};
  for (const [name, raw] of Object.entries(input.pages)) {
    const page = PageSchema.safeParse(raw);
    if (!page.success) fail(`page ${name}`, page.error);
    if (page.data.id !== name) throw new Error(`Invalid page ${name}: its id is ${page.data.id}`);
    pages[name] = page.data;
  }
  for (const route of site.data.routes) {
    if (!pages[route.page]) throw new Error(`Invalid site: route ${route.path} renders unknown page ${route.page}`);
    const names = [...route.path.matchAll(/:([a-zA-Z0-9]+)/g)].map((match) => match[1]);
    for (const name of names) if (!route.params?.[name]) throw new Error(`Invalid site: route ${route.path} does not say where :${name} comes from`);
  }
  if (site.data.notFound && !pages[site.data.notFound.page]) throw new Error(`Invalid site: notFound renders unknown page ${site.data.notFound.page}`);
  const chrome = [...site.data.chrome.before, ...site.data.chrome.after];
  for (const page of Object.values(pages)) {
    const seen = new Set<string>();
    for (const node of walk([...chrome, ...page.children])) {
      if (seen.has(node.id)) throw new Error(`Invalid page ${page.id}: duplicate node id ${node.id}`);
      seen.add(node.id);
      if (knownTypes && !knownTypes.has(node.type)) throw new Error(`Invalid page ${page.id}: node ${node.id} has unregistered type ${node.type}`);
    }
  }
  return { site: site.data, pages };
}
