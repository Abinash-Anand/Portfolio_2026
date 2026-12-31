// Post-build share pages: one static HTML entry and one 1200×630 PNG card per visible project, plus a card for the
// index. Link previews (LinkedIn, Slack, X, iMessage) read only the HTML a URL returns, never what the app renders,
// so `/projects/<slug>` needs its own <title>/description/OpenGraph tags. Each page is the built index.html with
// only its head metadata swapped: the same bundle loads and the app's project route opens the overlay.
//
// Input is the validated snapshot the build already rendered (src/app/generated/portfolio.json), normalized
// through the same repository the app uses, so a card can never show a field the site does not. Absolute URLs come
// from SITE_URL or Vercel's production domain; without one, image and canonical tags are omitted (previews then
// show text only) rather than pointing at a guessed host.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { Portfolio } from "../src/app/domain/portfolioData.ts";
import { validateGeneratedPortfolio } from "../src/app/application/portfolioContract.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { indexTitle, projectTitle } from "../src/projectRoute.ts";
import { existsSync, readFileSync } from "node:fs";
import { configPresentation } from "../config/presentation.ts";
import { parsePresentation } from "../src/schema/presentation.ts";
import type { Site } from "../src/schema/site.ts";
import { fillTemplate, isPresent, resolvePath } from "../src/engine/bindings.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
export const cardSize = { width: 1200, height: 630 } as const;
// Card colours are the case-study overlay's tokens (config/theme.json), so a theme change reaches the share images.
// The presentation the content step wrote (config/ or the dashboard's published documents).
const generatedPresentation = fileURLToPath(new URL("../src/app/generated/presentation.json", import.meta.url));
const presentation = parsePresentation(existsSync(generatedPresentation) ? JSON.parse(readFileSync(generatedPresentation, "utf8")) : configPresentation);
const colors = presentation.theme.color;
const tone = { surface: colors.dark, text: colors.light, label: colors["gray-163"], body: colors["gray-183"], rule: colors["gray-69"] };

export type ShareMeta = { readonly title: string; readonly description: string; readonly path: string; readonly image: string };
export type ShareCard = { readonly eyebrow: string; readonly kind: string; readonly title: string; readonly description?: string; readonly footer: readonly [string, string] };

const escapeAttribute = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeText = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Absolute site origin with no trailing slash, or null when none is configured. */
export function siteOrigin(env: Readonly<Record<string, string | undefined>>): string | null {
  const raw = env.SITE_URL?.trim() || (env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL.trim()}` : "");
  if (!raw) return null;
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.hostname !== "localhost") throw new Error(`SITE_URL must be https: ${raw}`);
  return url.origin;
}

/** Replaces the document's title, description, canonical, OpenGraph and Twitter tags; leaves everything else intact. */
export function withShareMeta(html: string, meta: ShareMeta, origin: string | null): string {
  if (!/<\/head>/i.test(html)) throw new Error("index.html has no </head>");
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<meta\s+(?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "");
  const url = origin ? `${origin}${meta.path}` : null;
  const image = origin ? `${origin}${meta.image}` : null;
  const tags = [
    `<title>${escapeText(meta.title)}</title>`,
    `<meta name="description" content="${escapeAttribute(meta.description)}">`,
    url && `<link rel="canonical" href="${escapeAttribute(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escapeAttribute(meta.title)}">`,
    `<meta property="og:description" content="${escapeAttribute(meta.description)}">`,
    url && `<meta property="og:url" content="${escapeAttribute(url)}">`,
    image && `<meta property="og:image" content="${escapeAttribute(image)}">`,
    image && `<meta property="og:image:width" content="${cardSize.width}">`,
    image && `<meta property="og:image:height" content="${cardSize.height}">`,
    image && `<meta property="og:image:alt" content="${escapeAttribute(meta.title)}">`,
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escapeAttribute(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeAttribute(meta.description)}">`,
    image && `<meta name="twitter:image" content="${escapeAttribute(image)}">`,
  ].filter(Boolean);
  return stripped.replace(/\s*<\/head>/i, () => `\n    ${tags.join("\n    ")}\n  </head>`);
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: string | Node | readonly (Node | string)[] } };
const el = (style: Record<string, unknown>, children?: Node["props"]["children"]): Node => ({ type: "div", props: { style, children } });
const clamp = (text: string, max: number) => text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;

/** Editorial dark card matching the case-study overlay: hairlines, Inter, no imagery or gradients. */
export function cardTree(card: ShareCard): Node {
  const titleSize = card.title.length > 40 ? 64 : card.title.length > 22 ? 80 : 104;
  // An absolutely positioned frame inside a fixed-size root: satori sizes percentage boxes with padding as content-box.
  return el({ width: cardSize.width, height: cardSize.height, display: "flex", background: tone.surface, color: tone.text, fontFamily: "Inter" }, el({ position: "absolute", top: 60, left: 72, right: 72, bottom: 56, display: "flex", flexDirection: "column" }, [
    el({ display: "flex", justifyContent: "space-between", fontSize: 20, letterSpacing: 2.4, textTransform: "uppercase", color: tone.label, paddingBottom: 26, borderBottom: `1px solid ${tone.rule}` }, [el({}, card.eyebrow), el({}, card.kind)]),
    el({ display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "center" }, [
      el({ fontSize: titleSize, fontWeight: 500, letterSpacing: -titleSize * 0.045, lineHeight: 1.02 }, clamp(card.title, 70)),
      ...(card.description ? [el({ marginTop: 30, fontSize: 30, lineHeight: 1.4, color: tone.body, maxWidth: 940 }, clamp(card.description, 150))] : []),
    ]),
    el({ display: "flex", justifyContent: "space-between", fontSize: 22, color: tone.label, paddingTop: 26, borderTop: `1px solid ${tone.rule}` }, [el({}, card.footer[0]), el({}, card.footer[1])]),
  ]));
}

export async function renderCard(card: ShareCard, fonts: { regular: Buffer; medium: Buffer }): Promise<Buffer> {
  const svg = await satori(cardTree(card) as unknown as Parameters<typeof satori>[0], {
    ...cardSize,
    fonts: [{ name: "Inter", data: fonts.regular, weight: 400, style: "normal" }, { name: "Inter", data: fonts.medium, weight: 500, style: "normal" }],
  });
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: cardSize.width } }).render().asPng());
}

export type SharePage = { readonly path: string; readonly html: string; readonly imagePath: string; readonly card: ShareCard };

/** Static routes of site.json (no parameters, not home) plus the not-found page: one HTML entry each. */
function routePages(portfolio: Portfolio, indexHtml: string, origin: string | null, site: Site): SharePage[] {
  const scope = { content: portfolio, site };
  const byline = indexTitle(portfolio.person);
  const page = (path: string, file: string, slug: string, titleTemplate: string, descriptionTemplate: string | undefined, copy: { eyebrow: string; title: string; intro?: string }): SharePage => {
    const title = fillTemplate(titleTemplate, scope);
    const description = descriptionTemplate ? fillTemplate(descriptionTemplate, scope) : portfolio.person.summary;
    const image = `/og/pages/${slug}.png`;
    return {
      path: file,
      imagePath: image,
      card: { eyebrow: copy.eyebrow, kind: "Page", title: copy.title, description: copy.intro ?? description, footer: [byline, ""] },
      html: withShareMeta(indexHtml, { title, description, path, image }, origin),
    };
  };
  const pages = portfolio.pages as unknown as Record<string, { eyebrow: string; title: string; intro?: string }>;
  const statics = site.routes.filter((route) => route.path !== "/" && !route.path.includes(":") && (!route.visibleWhen || isPresent(resolvePath(route.visibleWhen, scope)))).map((route) => {
    const slug = route.path.slice(1).replace(/\//g, "-");
    return page(route.path, `${route.path}/index.html`, slug, route.title, route.description, pages[route.page] ?? { eyebrow: "", title: fillTemplate(route.title, scope) });
  });
  // 404.html: served for unknown paths (Vercel, nginx). No canonical: it has no address of its own.
  const notFound = site.notFound ? [{ ...page("/404", "/404.html", "not-found", site.notFound.title, site.notFound.description, portfolio.pages.notFound) }] : [];
  return [...statics, ...notFound.map((entry) => ({ ...entry, html: entry.html.replace(/\s*<link rel="canonical"[^>]*>|\s*<meta property="og:url"[^>]*>/g, "").replace(/<title>/, '<meta name="robots" content="noindex">\n    <title>') }))];
}

/** Person structured data (schema.org) for the home page, from content only: lets search engines show the owner's
 * name, role and profiles correctly. `<` is escaped so content can never close the script element. */
export function personJsonLd(portfolio: Portfolio, origin: string | null): string {
  const { person, contact } = portfolio;
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.role,
    description: person.summary,
    homeLocation: { "@type": "Place", name: person.location },
    ...(origin ? { url: `${origin}/`, image: `${origin}/og/index.png` } : {}),
    sameAs: contact.socials.map((social) => social.href),
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

/** Site address of a written page: "/projects/x/index.html" → "/projects/x", "/index.html" → "/". */
const pageAddress = (file: string) => file.replace(/\/?index\.html$/, "") || "/";

/** sitemap.xml: every page the build writes (not the 404 page), plus event pages, which the app serves. */
export function sitemapXml(pages: readonly SharePage[], portfolio: Portfolio, origin: string, site: Site = presentation.bundle.site): string {
  const scope = { content: portfolio, site };
  const eventsShown = site.routes.some((route) => route.path === "/events/:slug" && (!route.visibleWhen || isPresent(resolvePath(route.visibleWhen, scope))));
  const addresses = [
    ...pages.filter((page) => page.path !== "/404.html").map((page) => pageAddress(page.path)),
    ...(eventsShown ? portfolio.events.map((event) => `/events/${encodeURIComponent(event.slug)}`) : []),
  ];
  const urls = [...new Set(addresses)].map((address) => `  <url><loc>${escapeText(`${origin}${address}`)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** robots.txt: every crawler may read the public site; the dashboard sends its own noindex header. */
export function robotsTxt(origin: string | null): string {
  return `User-agent: *\nAllow: /\nDisallow: /admin/\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ""}`;
}

/** Every page and card the build emits, derived only from the normalized portfolio. Pure, so tests can call it. */
export function sharePages(portfolio: Portfolio, indexHtml: string, origin: string | null, site: Site = presentation.bundle.site): SharePage[] {
  const person = portfolio.person;
  const byline = indexTitle(person);
  const index: SharePage = {
    path: "/index.html",
    imagePath: "/og/index.png",
    card: { eyebrow: person.location, kind: "Portfolio", title: person.name, description: person.summary, footer: [person.role, portfolio.sections.projects.eyebrow] },
    html: withShareMeta(indexHtml, { title: indexTitle(person), description: person.summary, path: "/", image: "/og/index.png" }, origin).replace(/\s*<\/head>/i, () => `\n    ${personJsonLd(portfolio, origin)}\n  </head>`),
  };
  const projects = portfolio.projects.map((project, position): SharePage => {
    const { slug, title, description, category, year } = project.metadata;
    const summary = description ?? `${title} — a case study by ${person.name}.`;
    const image = `/og/projects/${slug}.png`;
    return {
      path: `/projects/${slug}/index.html`,
      imagePath: image,
      card: { kind: "Case study", eyebrow: `${portfolio.sections.projects.eyebrow} / ${String(position + 1).padStart(2, "0")}${category ? ` · ${category}` : ""}`, title, description, footer: [byline, year ?? ""] },
      html: withShareMeta(indexHtml, { title: projectTitle(title, person), description: summary, path: `/projects/${encodeURIComponent(slug)}`, image }, origin),
    };
  });
  return [index, ...projects, ...routePages(portfolio, indexHtml, origin, site)];
}

export async function writeSharePages(dist: string, generated: unknown, env: Readonly<Record<string, string | undefined>>): Promise<SharePage[]> {
  const { document } = validateGeneratedPortfolio(generated);
  const portfolio = createPortfolioRepository(document).getPortfolio();
  const origin = siteOrigin(env);
  const pages = sharePages(portfolio, await readFile(resolve(dist, "index.html"), "utf8"), origin);
  const require = createRequire(import.meta.url);
  const fonts = {
    regular: await readFile(require.resolve("@fontsource/inter/files/inter-latin-400-normal.woff")),
    medium: await readFile(require.resolve("@fontsource/inter/files/inter-latin-500-normal.woff")),
  };
  for (const page of pages) {
    for (const [path, data] of [[page.path, page.html], [page.imagePath, await renderCard(page.card, fonts)]] as const) {
      const target = resolve(dist, `.${path}`);
      await mkdir(resolve(target, ".."), { recursive: true });
      await writeFile(target, data);
    }
  }
  await writeFile(resolve(dist, "robots.txt"), robotsTxt(origin));
  if (origin) await writeFile(resolve(dist, "sitemap.xml"), sitemapXml(pages, portfolio, origin));
  if (!origin) console.warn("share-pages: no SITE_URL or VERCEL_PROJECT_PRODUCTION_URL; image and canonical tags were omitted");
  return pages;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const generated = JSON.parse(await readFile(resolve(root, "src/app/generated/portfolio.json"), "utf8"));
  writeSharePages(resolve(root, "dist"), generated, process.env).then(
    (pages) => console.log(`share-pages: ${pages.length} pages (${pages.map((page) => page.path).join(", ")})`),
    (error: unknown) => { console.error(`share-pages failed: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; },
  );
}
