import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { indexTitle, projectTitle } from "../src/projectRoute.ts";
import { fillTemplate, resolvePath, resolveValue } from "../src/engine/bindings.ts";
import { matchPath, resolveRoute } from "../src/engine/router.ts";
import { NodeSchema } from "../src/schema/node.ts";
import { parseSiteBundle } from "../src/schema/site.ts";
import { loadApp, presentationFiles, root } from "./helpers/app.mjs";

// The schema-driven engine (SCHEMA_DRIVEN_ARCHITECTURE.md): config validation, bindings, routing, actions, the
// recursive renderer's safe fallback, and the layering rules that keep components free of content and effects.

const read = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
const fixture = read("fixtures/portfolio.fixture.json");
const realDocument = read("portfolio.json");
const storeFor = (document) => new PortfolioStore(createPortfolioRepository(document));
const configPages = () => Object.fromEntries(readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), read(`config/pages/${name}`)]));
const config = () => ({ site: read("config/site.json"), pages: configPages() });
// The redesign's home layout (index hero, numbers first). Kept registered so a snapshot published with it still builds.
const redesignConfig = () => ({ ...config(), pages: { ...configPages(), home: read("tests/helpers/redesign-home.json") } });
const { App, load } = loadApp(storeFor(fixture));
const { componentRegistry, registeredTypes } = load("src/registry/componentRegistry.ts");
const { staticProblems } = load("src/engine/SchemaRenderer.tsx");
const { createNodeActions } = load("src/engine/actions.ts");
// Objects created inside the loader's VM have their own prototypes; compare their JSON.
const plain = (value) => JSON.parse(JSON.stringify(value));

function* nodes(list) {
  for (const node of list) {
    yield node;
    if (node.children) yield* nodes(node.children);
  }
}

test("the repository's site bundle is valid and every node is renderable by the registry", () => {
  const bundle = parseSiteBundle(config(), registeredTypes);
  const all = [...bundle.site.chrome.before, ...bundle.site.chrome.after, ...Object.values(bundle.pages).flatMap((page) => page.children)];
  for (const node of nodes(all)) assert.equal(staticProblems(node, componentRegistry[node.type]), null, `${node.id} (${node.type})`);
  assert.ok(bundle.site.routes.some((route) => route.path === "/"), "a root route exists");
});

test("the index hero shows sourced featured work and makes the CV action conditional on a published resume", () => {
  const portfolio = storeFor(fixture).portfolio;
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(redesignConfig(), registeredTypes) }));
  const hero = html.slice(html.indexOf('<section class="hero-index"'), html.indexOf('<section class="hero-index"') + 7000);
  assert.match(hero, /Building software/);
  assert.match(hero, /Available for selected projects/);
  assert.match(hero, /href="\/projects"[^>]*>See all projects/);
  assert.match(hero, /href="\/projects\/code-sentinel"/);
  assert.match(hero, /Under a minute/);
  assert.doesNotMatch(hero, /Download CV/);
  assert.equal(portfolio.projects.filter((project) => project.metadata.featured).length, 1);

  const withResume = structuredClone(fixture);
  withResume.resume = { label: "Download CV", href: "https://resume.example.test/cv.pdf" };
  const resumeStore = storeFor(withResume);
  const resumedHtml = renderToStaticMarkup(React.createElement(App, { store: resumeStore, bundle: parseSiteBundle(redesignConfig(), registeredTypes) }));
  const resumedHero = resumedHtml.slice(resumedHtml.indexOf('<section class="hero-index"'), resumedHtml.indexOf('<section class="hero-index"') + 7000);
  assert.match(resumedHero, /href="https:\/\/resume\.example\.test\/cv\.pdf"[^>]*download/);
  assert.match(resumedHero, /Download CV/);
});

test("numbers first renders repository results with case-study and role links", () => {
  const store = storeFor(realDocument);
  const html = renderToStaticMarkup(React.createElement(App, { store, bundle: parseSiteBundle(redesignConfig(), registeredTypes) }));
  assert.match(html, /class="results page-section" id="results"/);
  // Values count up (src/primitives/CountUp.tsx); screen readers get the final text, which the markup carries as written.
  assert.match(html, /href="\/projects\/parkrabbit"[^>]*><b><span><span aria-hidden="true" class="count-up-digits">500\+<\/span><span class="visually-hidden">500\+<\/span>/);
  assert.match(html, /href="\/experience#letstream"[^>]*><b><span><span aria-hidden="true" class="count-up-digits">40%<\/span><span class="visually-hidden">40%<\/span>/);
  assert.match(html, /Letstream · Software Development Engineer I/);
  // That layout sets no limit: the first six results in content order.
  assert.equal((html.match(/class="result-item/g) ?? []).length, 6);
});

test("schemas reject CSS, unknown actions, bad paths, duplicate ids and dangling routes", () => {
  const node = (extra) => ({ id: "n", type: "hero", ...extra });
  assert.equal(NodeSchema.safeParse(node({ style: { color: "red" } })).success, false, "raw CSS in style");
  assert.equal(NodeSchema.safeParse(node({ style: { variant: "Big Red" } })).success, false, "a variant that is not a token");
  assert.equal(NodeSchema.safeParse(node({ className: "x" })).success, false, "class names");
  assert.equal(NodeSchema.safeParse(node({ actions: [{ trigger: "onClick", type: "eval", code: "alert(1)" }] })).success, false, "unknown action type");
  assert.equal(NodeSchema.safeParse(node({ bind: { title: "window.location" } })).success, false, "a binding outside the data roots");
  assert.equal(NodeSchema.safeParse(node({ type: "Hero" })).success, false, "a component type that is not a registry key");
  const duplicate = config();
  duplicate.pages.home.children.push({ id: "hero", type: "hero" });
  assert.throws(() => parseSiteBundle(duplicate), /duplicate node id hero/);
  const dangling = config();
  dangling.site.routes.push({ path: "/elsewhere", page: "elsewhere", title: "x" });
  assert.throws(() => parseSiteBundle(dangling), /unknown page elsewhere/);
  const missingNotFound = config();
  missingNotFound.site.notFound.page = "gone";
  assert.throws(() => parseSiteBundle(missingNotFound), /notFound renders unknown page gone/);
  const unregistered = config();
  unregistered.pages.home.children.push({ id: "mystery", type: "mystery_widget" });
  assert.throws(() => parseSiteBundle(unregistered, registeredTypes), /unregistered type mystery_widget/);
  const paramless = config();
  delete paramless.site.routes.find((route) => route.path === "/projects/:slug").params;
  assert.throws(() => parseSiteBundle(paramless), /does not say where :slug comes from/);
});

test("bindings resolve paths, filters, templates and payload values", () => {
  const scope = { content: { projects: [{ metadata: { slug: "a", title: "A" } }, { metadata: { slug: "b", title: "B" } }], person: { name: "N" } }, params: { slug: "b" }, item: { id: 7 }, index: 2, modal: { "service-detail": { id: "s1" } } };
  assert.equal(resolvePath("content.projects[metadata.slug=$params.slug].metadata.title", scope), "B");
  assert.equal(resolvePath("content.projects[metadata.slug=a].metadata.title", scope), "A");
  assert.equal(resolvePath("content.projects[metadata.slug=zzz]", scope), undefined);
  assert.equal(resolvePath("content.person.missing.deeper", scope), undefined);
  assert.equal(resolvePath("$modal.service-detail.id", scope), "s1");
  assert.equal(resolvePath("content.projects.1.metadata.slug", scope), "b");
  assert.equal(resolvePath("content.constructor", scope), undefined, "no prototype access");
  assert.equal(fillTemplate("/projects/{$params.slug} · {content.person.name}{content.none}", scope), "/projects/b · N");
  assert.equal(resolveValue("$index", scope), 2, "bare paths keep their type");
  assert.equal(resolveValue("{$item.id}", scope), "7");
  assert.equal(resolveValue("email", scope), "email");
  assert.throws(() => resolvePath("window.x", scope), /Unknown data root/);
});

test("the router matches parameters and falls back for unknown entities and malformed paths", () => {
  const { site } = parseSiteBundle(config());
  const content = storeFor(fixture).portfolio;
  const scope = { content };
  const slug = content.projects[0].metadata.slug;
  assert.deepEqual(matchPath("/projects/:slug", "/projects/a%20b/"), { slug: "a b" });
  assert.equal(matchPath("/projects/:slug", "/projects"), null);
  assert.equal(matchPath("/projects/:slug", "/projects/%E0%A4%A"), null, "malformed encoding does not match");
  const project = resolveRoute(site.routes, `/projects/${slug}`, scope);
  assert.equal(project.redirect, undefined);
  assert.equal(project.match.route.path, "/projects/:slug");
  assert.equal(project.match.params.project, content.projects[0]);
  assert.equal(project.match.route.overlay, true, "a project opens as an overlay over another page");
  for (const path of ["/projects/not-a-project", "/projects/a/b"]) assert.equal(resolveRoute(site.routes, path, scope).redirect, "/", path);
  for (const path of ["/projects", "/projects/", "/about", "/experience", "/contact"]) {
    const page = resolveRoute(site.routes, path, scope, site.notFound);
    assert.equal(page.redirect, undefined, path);
    assert.equal(page.match.route.page, path.replace(/\/$/, "").slice(1), path);
  }
  const unknown = resolveRoute(site.routes, "/somewhere-else", scope, site.notFound);
  assert.equal(unknown.redirect, undefined, "paths outside every route keep their URL");
  assert.equal(unknown.match.route.page, "not-found");
  assert.equal(resolveRoute(site.routes, "/somewhere-else", scope).match.route.path, "/", "without notFound, the home page renders");
});

test("route titles in site.json match the titles the share pages use", () => {
  const { site } = parseSiteBundle(config());
  const content = storeFor(realDocument).portfolio;
  const [index, projectRoute] = [site.routes.find((route) => route.path === "/"), site.routes.find((route) => route.path === "/projects/:slug")];
  assert.equal(fillTemplate(index.title, { content }), indexTitle(content.person));
  for (const project of content.projects) assert.equal(fillTemplate(projectRoute.title, { content, params: { project } }), projectTitle(project.metadata.title, content.person));
});

test("the dispatcher runs a trigger's actions in order with typed analytics, and links keep native modified clicks", () => {
  const calls = [];
  const engine = {
    router: { href: (path) => `/base${path}`, navigate: (path, options) => calls.push(["navigate", path, options]), back: (fallback) => calls.push(["back", fallback]) },
    modals: { open: (id, item) => calls.push(["open", id, item]), close: (id) => calls.push(["close", id]) },
    analytics: { track: (event) => calls.push(["track", event]) },
  };
  const actions = createNodeActions([
    { trigger: "onItemOpen", type: "navigate", to: "/projects/{$item.slug}", overlay: true },
    { trigger: "onItemOpen", type: "track", event: { name: "project_open", projectIndex: "$index" } },
    { trigger: "onBad", type: "track", event: { name: "project_open", projectIndex: "not-a-number" } },
    { trigger: "onStory", type: "openModal", modal: "story", item: "$item" },
    { trigger: "onClose", type: "closeModal", modal: "story" },
  ], { content: {} }, engine);
  const payload = { item: { slug: "x" }, index: 3 };
  assert.equal(actions.href("onItemOpen", payload), "/base/projects/x");
  assert.equal(actions.href("onStory", payload), undefined);
  let prevented = 0;
  const click = (init) => actions.link("onItemOpen", payload)({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...init, preventDefault: () => prevented++ });
  for (const modifier of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) click(modifier);
  assert.equal(calls.length, 0, "modified and middle clicks run nothing");
  click({});
  assert.equal(prevented, 1);
  assert.deepEqual(plain(calls.splice(0)), [["navigate", "/projects/x", { overlay: true }], ["track", { name: "project_open", projectIndex: 3 }]]);
  const warn = console.warn;
  console.warn = () => {};
  actions.emit("onBad", payload);
  console.warn = warn;
  assert.deepEqual(calls.splice(0), [], "an event that fails the analytics schema is not sent");
  actions.emit("onStory", payload);
  actions.emit("onClose");
  assert.deepEqual(plain(calls), [["open", "story", { slug: "x" }], ["close", "story"]]);
});

test("a node that cannot render degrades to nothing in production while the rest of the page renders", () => {
  const bundle = config();
  bundle.pages.home.children.splice(1, 0,
    { id: "mystery", type: "mystery_widget" },
    { id: "broken-header", type: "section_header", bind: { title: "content.person" } },
    { id: "bad-trigger", type: "hero", props: { anchor: "x" }, bind: { person: "content.person", scrollCue: "content.hero.scrollCue" }, actions: [{ trigger: "onNothing", type: "closeModal", modal: "x" }] },
  );
  const errors = [];
  const error = console.error;
  console.error = (message) => errors.push(String(message));
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(bundle) }));
  console.error = error;
  // The home hero is the cinematic variant since 2026-12-23 (owner choice); either variant counts as the one hero.
  assert.match(html, /class="hero( hero-cine)? pinned-track"/);
  assert.match(html, /id="work"/);
  assert.match(html, /<footer>/);
  assert.equal((html.match(/class="hero( hero-cine)? pinned-track"/g) ?? []).length, 1, "the hero with an unsupported trigger is skipped");
  assert.doesNotMatch(html, /schema-diagnostic/, "no diagnostics in production");
  assert.ok(errors.some((message) => /mystery.*unregistered/.test(message)));
  assert.ok(errors.some((message) => /broken-header.*(index|eyebrow|title)/.test(message)));
  assert.ok(errors.some((message) => /bad-trigger.*unsupported trigger onNothing/.test(message)));
});

test("page composition is data: reordering and removing nodes in JSON changes the page without code", () => {
  const bundle = config();
  const children = bundle.pages.home.children;
  const contact = children.findIndex((node) => node.id === "contact");
  const [contactNode] = children.splice(contact, 1);
  children.splice(1, 0, contactNode);
  bundle.pages.home.children = children.filter((node) => node.id !== "stack");
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(bundle) }));
  assert.ok(html.indexOf('id="contact"') < html.indexOf('id="work"'), "contact moved before work");
  assert.doesNotMatch(html, /stack-field/, "the stack section is gone");
});

test("motion is a token: style.motion none removes scroll scenes and reveals from a subtree", () => {
  const bundle = config();
  for (const node of bundle.pages.home.children) node.style = { ...node.style, motion: "none" };
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(bundle) }));
  const main = html.slice(html.indexOf("<main>"), html.indexOf("</main>"));
  assert.doesNotMatch(main, /data-scroll-scene|data-scroll-layer/);
  assert.doesNotMatch(main, /class="(?:[^"]* )?reveal(?: [^"]*)?"/, "no element waits for a reveal");
  const animated = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture) }));
  assert.match(animated, /data-scroll-scene/);
});

test("components hold no content, config or effects of their own", () => {
  for (const { path, source } of presentationFiles()) {
    if (path === "src/App.tsx") continue;
    assert.doesNotMatch(source, /from ["'][./]*config\//, `${path}: components must not import config files`);
    assert.doesNotMatch(source, /import\s+\{[^}]*\b(portfolioStore|siteBundle)\b/, `${path}: components must not import content or the bundle`);
    if (/^src\/(blocks|chrome|primitives)\//.test(path)) {
      assert.doesNotMatch(source, /\.track\(|history\.(push|replace)State|location\.(href|assign)/, `${path}: effects go through actions`);
    }
  }
});

test("page primitives: page_header, page_links, text_link and not_found validate their props and render real links", () => {
  const noActions = { emit() {}, href: () => undefined, link: () => () => {} };
  const render = (type, props) => {
    const entry = componentRegistry[type];
    const parsed = entry.props.safeParse(props);
    assert.ok(parsed.success, `${type}: ${parsed.error?.message}`);
    return renderToStaticMarkup(React.createElement(entry.component, { ...parsed.data, actions: noActions }));
  };
  const header = render("page_header", { eyebrow: "Work", title: "Projects", intro: "Everything I have shipped." });
  assert.match(header, /<h1[^>]*tabindex="-1"[^>]*>Projects<\/h1>/);
  assert.match(header, /Everything I have shipped\./);
  assert.doesNotMatch(render("page_header", { eyebrow: "Work", title: "Projects" }), /page-header-intro/);
  const links = render("page_links", { label: "Pages", current: "/about", items: [{ label: "Projects", to: "/projects" }, { label: "About", to: "/about" }] });
  assert.match(links, /<nav class="page-links" aria-label="Pages">/);
  assert.match(links, /href="\/projects"/);
  assert.match(links, /href="\/about" aria-current="page"/);
  assert.equal((links.match(/aria-current/g) ?? []).length, 1);
  assert.match(render("text_link", { label: "View all", to: "/projects" }), /<a class="text-link" href="\/projects">View all/);
  assert.match(render("not_found", { message: "Nothing here.", homeLabel: "Back home" }), /Nothing here\.[\s\S]*href="\/"[^>]*>Back home/);
  assert.equal(componentRegistry.page_links.props.safeParse({ label: "Pages", items: [] }).success, false, "at least one link");
  assert.equal(componentRegistry.text_link.props.safeParse({ label: "x", to: "https://elsewhere.example" }).success, false, "internal paths only");
  for (const type of ["page_links", "text_link", "not_found"]) assert.deepEqual([...componentRegistry[type].triggers], ["onNavigate"]);
});

test("engineering matrix: filled marks need discipline-tagged evidence, outlined marks only a tag", () => {
  const { engineeringMatrix } = load("src/blocks/EngineeringMatrix.tsx");
  const portfolio = storeFor(fixture).portfolio;
  const matrix = plain(engineeringMatrix(portfolio.disciplines, portfolio.projects));
  assert.equal(matrix.length, portfolio.disciplines.length);
  portfolio.disciplines.forEach((discipline, row) => portfolio.projects.forEach((project, column) => {
    const mark = matrix[row][column];
    const proof = project.metadata.evidence.find((item) => item.discipline === discipline.id && item.evidence);
    if (proof) assert.deepEqual(mark, { level: "evidence", text: proof.text, evidence: proof.evidence });
    else if (project.metadata.disciplines.includes(discipline.id)) assert.deepEqual(mark, { level: "tagged" });
    else assert.equal(mark, null);
  }));
  assert.ok(matrix.flat().some((mark) => mark?.level === "evidence"), "the fixture exercises filled marks");
  // The matrix lives on /about (taken off the home page on 2026-12-23): render that page as the entry page.
  const aboutFirst = config();
  aboutFirst.pages.home = { ...aboutFirst.pages.about, id: "home" };
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(aboutFirst) }));
  // B07A (M2.6): disciplines as toggle buttons and the first one's evidence panel.
  assert.match(html, /<div class="engineering-disciplines" role="group" aria-label="[^"]+">/);
  assert.equal((html.match(/class="engineering-discipline" aria-pressed="true"/g) ?? []).length, 1);
  assert.equal((html.match(/class="engineering-discipline"/g) ?? []).length, portfolio.disciplines.length);
});

test("visibleWhen: empty events hide the /events route; events show in the Work strip and the route", () => {
  const empty = structuredClone(fixture);
  empty.events = [];
  const { site } = parseSiteBundle(config());
  const without = renderToStaticMarkup(React.createElement(App, { store: storeFor(empty) }));
  // Field log left home (owner review 2026-12-24): events live in the Work strip, behind its Products · Events switch.
  assert.doesNotMatch(without, /id="events"|events-list|project-curve-source|data-kind="event"/);
  assert.equal(resolveRoute(site.routes, "/events", { content: storeFor(empty).portfolio }, site.notFound).match.route.page, "not-found");
  const withEvents = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture) }));
  assert.doesNotMatch(withEvents, /<section[^>]*id="events"/);
  assert.match(withEvents, /class="project-curve-source"/);
  assert.equal((withEvents.match(/data-kind="event"/g) ?? []).length, fixture.events.length);
  assert.match(withEvents, /href="\/events\/[^"]+"/);
  assert.equal(resolveRoute(site.routes, "/events", { content: storeFor(fixture).portfolio }, site.notFound).match.route.page, "events");
  assert.equal(NodeSchema.safeParse({ id: "n", type: "hero", visibleWhen: "window.x" }).success, false, "visibleWhen is a data path");
});

test("actions only navigate within the site and only open https or mailto links (pages can come from the dashboard)", () => {
  const { isSitePath, isExternalHref } = load("src/engine/actions.ts");
  for (const path of ["/", "/projects", "/projects/x", "/#work"]) assert.equal(isSitePath(path), true, path);
  for (const path of ["//evil.example", "javascript:alert(1)", "https://x.example", "/\\\\evil", "projects", "/a b"]) assert.equal(isSitePath(path), false, path);
  for (const href of ["https://x.example", "mailto:me@x.example"]) assert.equal(isExternalHref(href), true, href);
  for (const href of ["javascript:alert(1)", "http://x.example", "data:text/html,x", "//x.example"]) assert.equal(isExternalHref(href), false, href);
  assert.equal(componentRegistry.text_link.props.safeParse({ label: "x", to: "//evil.example" }).success, false);
});

test("hidden: a node the page editor hides is kept in the page but not rendered", () => {
  const bundle = config();
  bundle.pages.home.children.find((node) => node.id === "engineering").hidden = true;
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(bundle) }));
  assert.doesNotMatch(html, /id="engineering"/);
  assert.match(html, /id="contact"|class="contact/);
  assert.equal(NodeSchema.safeParse({ id: "n", type: "hero", hidden: "yes" }).success, false);
});

// B10 (M3.4): one project is a feature card, several are rows; one event is a feature card, several are cards.
test("subpages: one project or event is a feature, several are a list", () => {
  const noActions = { emit() {}, href: () => "/x", link: () => () => {} };
  const portfolio = storeFor(fixture).portfolio;
  const render = (type, props) => {
    const entry = componentRegistry[type];
    const parsed = entry.props.safeParse(props);
    assert.ok(parsed.success, `${type}: ${parsed.error?.message}`);
    return renderToStaticMarkup(React.createElement(entry.component, { ...parsed.data, actions: noActions }));
  };
  const projects = portfolio.projects.slice(0, 4);
  assert.equal(projects.length, 4);
  const one = render("project_list", { projects: projects.slice(0, 1), labels: portfolio.labels, visualTravel: [40] });
  assert.match(one, /class="project-list project-list--single"><a class="project-feature/);
  assert.doesNotMatch(one, /class="project-row/);
  const four = render("project_list", { projects, labels: portfolio.labels, visualTravel: [40] });
  assert.equal((four.match(/<a class="project-row/g) ?? []).length, 4);
  assert.doesNotMatch(four, /project-feature/);
  const events = [...portfolio.events, ...portfolio.events, ...portfolio.events].slice(0, 3).map((event, index) => ({ ...event, slug: `${event.slug}-${index}` }));
  const oneEvent = render("events_list", { events: events.slice(0, 1), projects: portfolio.projects, labels: portfolio.labels });
  assert.match(oneEvent, /class="events-list events-list--single"/);
  const threeEvents = render("events_list", { events, projects: portfolio.projects, labels: portfolio.labels });
  assert.equal((threeEvents.match(/<li class="event-row/g) ?? []).length, 3);
  assert.doesNotMatch(threeEvents, /events-list--single/);
});
