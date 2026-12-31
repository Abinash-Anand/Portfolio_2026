import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { personJsonLd, robotsTxt, sharePages, sitemapXml, writeSharePages } from "../scripts/share-pages.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";

// Website audit (2026-12-31): the site told every search engine to stay away (robots.txt `Disallow: /` and a
// `noindex` tag on every page), had no sitemap and no structured data. See auditTaskList.md.

const root = resolve(import.meta.dirname, "..");
const fixture = JSON.parse(await readFile(resolve(root, "fixtures/portfolio.fixture.json"), "utf8"));
const portfolio = createPortfolioRepository(structuredClone(fixture)).getPortfolio();
const indexHtml = `<!doctype html>\n<html lang="en">\n  <head>\n    <title>x</title>\n  </head>\n  <body></body>\n</html>`;

test("search engines may index the public site: no Disallow-all, no noindex build setting", async () => {
  const site = JSON.parse(await readFile(resolve(root, ".figma/make/site.json"), "utf8"));
  assert.notEqual(site.robots?.index, false, "robots.index: false writes Disallow: / and a noindex tag on every page");
  const robots = robotsTxt("https://example.dev");
  assert.match(robots, /^User-agent: \*\nAllow: \/\n/);
  assert.doesNotMatch(robots, /^Disallow: \/$/m);
  assert.match(robots, /^Disallow: \/admin\/$/m);
  assert.match(robots, /^Sitemap: https:\/\/example\.dev\/sitemap\.xml$/m);
  assert.doesNotMatch(robotsTxt(null), /Sitemap/, "no guessed host without an origin");
});

test("the sitemap lists every public page and event, never the 404 page", () => {
  const pages = sharePages(portfolio, indexHtml, "https://example.dev");
  const xml = sitemapXml(pages, portfolio, "https://example.dev");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.ok(urls.includes("https://example.dev/"));
  for (const project of portfolio.projects) assert.ok(urls.includes(`https://example.dev/projects/${project.metadata.slug}`), project.metadata.slug);
  for (const event of portfolio.events) assert.ok(urls.includes(`https://example.dev/events/${event.slug}`), event.slug);
  for (const path of ["/projects", "/about", "/contact", "/experience"]) assert.ok(urls.includes(`https://example.dev${path}`), path);
  assert.ok(!urls.some((url) => /404/.test(url)));
  assert.equal(new Set(urls).size, urls.length, "no duplicates");
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
});

test("the home page carries Person structured data from content, and only the home page", () => {
  const pages = sharePages(portfolio, indexHtml, "https://example.dev");
  const home = pages.find((page) => page.path === "/index.html");
  const block = /<script type="application\/ld\+json">([^<]*)<\/script>/.exec(home.html);
  assert.ok(block, "home has JSON-LD");
  const data = JSON.parse(block[1]);
  assert.equal(data["@type"], "Person");
  assert.equal(data.name, portfolio.person.name);
  assert.equal(data.jobTitle, portfolio.person.role);
  assert.equal(data.url, "https://example.dev/");
  assert.deepEqual(data.sameAs, portfolio.contact.socials.map((social) => social.href));
  for (const page of pages.filter((entry) => entry !== home)) assert.doesNotMatch(page.html, /application\/ld\+json/, page.path);
  const hostile = { ...portfolio, person: { ...portfolio.person, name: "</script><script>alert(1)</script>" } };
  assert.doesNotMatch(personJsonLd(hostile, null), /<\/script><script>/, "content cannot close the script element");
});

test("the build writes robots.txt and sitemap.xml next to the pages", async () => {
  const dist = await mkdtemp(join(tmpdir(), "audit-"));
  try {
    await writeFile(join(dist, "index.html"), indexHtml);
    await writeSharePages(dist, { schemaVersion: 1, source: { mode: "fixture" }, document: fixture }, { SITE_URL: "https://example.dev" });
    assert.match(await readFile(join(dist, "robots.txt"), "utf8"), /Allow: \//);
    assert.match(await readFile(join(dist, "sitemap.xml"), "utf8"), /<loc>https:\/\/example\.dev\/<\/loc>/);
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});

test("Vercel serves the built files as they are, so unknown addresses get 404.html with status 404", async () => {
  const vercel = JSON.parse(await readFile(resolve(root, "vercel.json"), "utf8"));
  // The Vite framework preset answered every unknown address with the home page (status 200, a "soft 404").
  assert.equal(vercel.framework, null);
  assert.equal(vercel.outputDirectory, "dist");
  assert.equal(vercel.buildCommand, "pnpm build");
});

test("with a CV uploaded, Contact and the hero offer it as a download; without one, neither does", async () => {
  const React = (await import("react")).default;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { PortfolioStore } = await import("../src/app/application/PortfolioStore.ts");
  const { loadApp } = await import("./helpers/app.mjs");
  const storeFor = (document) => new PortfolioStore(createPortfolioRepository(document));
  const { App } = loadApp(storeFor(fixture));
  const withCv = structuredClone(fixture);
  withCv.resume = { label: "Download CV (PDF)", href: "https://cv.example.test/cv.pdf" };
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(withCv) }));
  // The home page renders lazily after the hero, so Contact's view is rendered on its own.
  const { createLoader } = await import("./helpers/app.mjs");
  const ContactView = createLoader({ react: React })("src/blocks/ContactView.tsx").default;
  const actions = { emit() {}, href: () => undefined, link: () => () => {} };
  const contactHtml = (resume) => renderToStaticMarkup(React.createElement(ContactView, { anchor: "contact", contact: withCv.contact, resume, actions }));
  assert.match(contactHtml(withCv.resume), /<a class="contact-cv" href="https:\/\/cv\.example\.test\/cv\.pdf" download="">Download CV \(PDF\) ↓<\/a>/);
  assert.doesNotMatch(contactHtml(null), /contact-cv/);
  assert.match(contactHtml(null), /<dl class="facts contact-facts reveal-meta">/);
  assert.match(html.slice(html.indexOf('class="hero-cine-copy"'), html.indexOf('class="hero-cine-proof"')), /href="https:\/\/cv\.example\.test\/cv\.pdf" download=""/);
  const without = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture) }));
  assert.doesNotMatch(without, /cv\.example/);
  assert.match(without, /<a class="skip-link" href="#main">Skip to content<\/a>/, "the skip link comes from content labels, with a default");
  assert.match(without, /<main id="main" tabindex="-1">/);
});
