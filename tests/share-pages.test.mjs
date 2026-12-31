import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { cardSize, renderCard, sharePages, siteOrigin, withShareMeta, writeSharePages } from "../scripts/share-pages.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";

// Share pages: link previews read only the HTML a URL returns, so each project URL gets its own head metadata and a
// PNG card. Everything is derived from the normalized portfolio the site itself renders.

const root = resolve(import.meta.dirname, "..");
const fixture = JSON.parse(await readFile(resolve(root, "fixtures/portfolio.fixture.json"), "utf8"));
const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Figma Make App</title>
    <meta name="description" content="old">
    <meta property="og:title" content="old">
    <meta name="twitter:card" content="old">
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>`;
const pngSize = (png) => ({ signature: png.subarray(1, 4).toString(), width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

test("head metadata is replaced, escaped and never duplicated; the app shell is untouched", () => {
  const html = withShareMeta(indexHtml, { title: `A "quoted" <title> & more`, description: "d", path: "/projects/x", image: "/og/projects/x.png" }, "https://example.dev");
  assert.equal((html.match(/<title>/g) ?? []).length, 1);
  assert.match(html, /<title>A "quoted" &lt;title&gt; &amp; more<\/title>/);
  assert.match(html, /<meta property="og:title" content="A &quot;quoted&quot; &lt;title&gt; &amp; more">/);
  for (const tag of ['name="description"', 'property="og:title"', 'name="twitter:card"']) assert.equal(html.split(tag).length - 1, 1, tag);
  assert.ok(!html.includes('content="old"'));
  assert.match(html, /<meta property="og:image" content="https:\/\/example\.dev\/og\/projects\/x\.png">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/example\.dev\/projects\/x">/);
  assert.ok(html.includes('<script type="module" crossorigin src="/assets/index-abc.js"></script>'));
  assert.ok(html.includes('<body><div id="root"></div></body>'));
});

test("without a configured origin, no image or canonical tag points at a guessed host", () => {
  const html = withShareMeta(indexHtml, { title: "t", description: "d", path: "/", image: "/og/index.png" }, null);
  assert.ok(!/og:image|og:url|canonical|twitter:image/.test(html));
  assert.match(html, /<meta name="twitter:card" content="summary">/);
});

test("the site origin comes from SITE_URL, then Vercel's production domain, and must be https", () => {
  assert.equal(siteOrigin({}), null);
  assert.equal(siteOrigin({ VERCEL_PROJECT_PRODUCTION_URL: "me.vercel.app" }), "https://me.vercel.app");
  assert.equal(siteOrigin({ SITE_URL: "https://me.dev/path/", VERCEL_PROJECT_PRODUCTION_URL: "me.vercel.app" }), "https://me.dev");
  assert.throws(() => siteOrigin({ SITE_URL: "http://me.dev" }), /https/);
});

test("one page and card per visible project plus the index, from normalized data only", () => {
  const document = structuredClone(fixture);
  document.projects[0].metadata = { schemaVersion: 1, title: "Bare" };
  const portfolio = createPortfolioRepository(document).getPortfolio();
  const pages = sharePages(portfolio, indexHtml, "https://example.dev");
  assert.deepEqual(pages.map((page) => page.path), ["/index.html", ...portfolio.projects.map((project) => `/projects/${project.metadata.slug}/index.html`), "/projects/index.html", "/experience/index.html", "/about/index.html", "/contact/index.html", "/events/index.html", "/impressum/index.html", "/privacy/index.html", "/404.html"]);
  assert.match(pages[0].html, new RegExp(`<title>${portfolio.person.name} · ${portfolio.person.role}</title>`));
  const bare = pages.find((page) => page.card.title === "Bare");
  assert.ok(bare);
  assert.match(bare.html, new RegExp(`<title>Bare — ${portfolio.person.name}</title>`));
  assert.equal(bare.card.description, undefined, "an absent description stays absent on the card");
  assert.deepEqual(bare.card.footer, [`${portfolio.person.name} · ${portfolio.person.role}`, ""]);
  for (const word of ["summary", "year", "category", "role"]) assert.ok(!JSON.stringify(bare.card).includes(`"${word}"`), word);
});

test("cards render as 1200×630 PNGs and the build step writes every page and image", async () => {
  const dist = await mkdtemp(join(tmpdir(), "share-pages-"));
  try {
    await writeFile(join(dist, "index.html"), indexHtml);
    const pages = await writeSharePages(dist, { schemaVersion: 1, source: { mode: "fixture" }, document: fixture }, { SITE_URL: "https://example.dev" });
    for (const page of pages) {
      assert.match(await readFile(join(dist, `.${page.path}`), "utf8"), /<meta property="og:image"/);
      assert.deepEqual(pngSize(await readFile(join(dist, `.${page.imagePath}`))), { signature: "PNG", ...cardSize });
    }
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});

test("every static route gets its own page with its title and description, plus a noindex 404 page", () => {
  const portfolio = createPortfolioRepository(structuredClone(fixture)).getPortfolio();
  const pages = sharePages(portfolio, indexHtml, "https://example.dev");
  for (const [route, copy] of [["projects", portfolio.pages.projects], ["experience", portfolio.pages.experience], ["about", portfolio.pages.about], ["contact", portfolio.pages.contact]]) {
    const page = pages.find((entry) => entry.path === `/${route}/index.html`);
    assert.ok(page, route);
    assert.match(page.html, new RegExp(`<title>${copy.title} — ${portfolio.person.name}</title>`));
    assert.match(page.html, new RegExp(`<meta name="description" content="${copy.description}">`));
    assert.match(page.html, new RegExp(`<link rel="canonical" href="https://example.dev/${route}">`));
    assert.equal(page.imagePath, `/og/pages/${route}.png`);
  }
  const notFound = pages.find((entry) => entry.path === "/404.html");
  assert.match(notFound.html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(notFound.html, /rel="canonical"|og:url/);
  assert.match(notFound.html, new RegExp(`<title>${portfolio.pages.notFound.title} — `));
});

test("a route hidden while its data is empty gets no share page", () => {
  const document = structuredClone(fixture);
  document.events = [];
  const pages = sharePages(createPortfolioRepository(document).getPortfolio(), indexHtml, null);
  assert.ok(!pages.some((page) => page.path === "/events/index.html"));
  assert.ok(sharePages(createPortfolioRepository(fixture).getPortfolio(), indexHtml, null).some((page) => page.path === "/events/index.html"));
});

test("share text containing $ replacement patterns is inserted literally", () => {
  const html = withShareMeta(indexHtml, { title: "Price $' and $` and $&", description: "d", path: "/", image: "/og/index.png" }, null);
  assert.match(html, /<title>Price \$' and \$` and \$&amp;<\/title>/);
});
