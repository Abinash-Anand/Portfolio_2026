import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { indexTitle, projectTitle } from "../src/projectRoute.ts";
import { fillTemplate, isVisibleValue, resolvePath, resolveValue } from "../src/engine/bindings.ts";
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
  assert.deepEqual([...registeredTypes].sort(), Object.keys(componentRegistry).sort(), "API's shared type list matches the component registry");
  const bundle = parseSiteBundle(config(), registeredTypes);
  const all = [...bundle.site.chrome.before, ...bundle.site.chrome.after, ...Object.values(bundle.pages).flatMap((page) => page.children)];
  for (const node of nodes(all)) assert.equal(staticProblems(node, componentRegistry[node.type]), null, `${node.id} (${node.type})`);
  assert.ok(bundle.site.routes.some((route) => route.path === "/"), "a root route exists");
});

test("schemas reject CSS, unknown actions, bad paths, duplicate ids and dangling routes", () => {
  const node = (extra) => ({ id: "n", type: "hero", ...extra });
  assert.equal(NodeSchema.safeParse(node({ style: { color: "red" } })).success, false, "raw CSS in style");
  assert.equal(NodeSchema.safeParse(node({ style: { variant: "Big Red" } })).success, false, "a variant that is not a token");
  assert.equal(NodeSchema.safeParse(node({ className: "x" })).success, false, "class names");
  assert.equal(NodeSchema.safeParse(node({ actions: [{ trigger: "onClick", type: "eval", code: "alert(1)" }] })).success, false, "unknown action type");
  assert.equal(NodeSchema.safeParse(node({ bind: { title: "window.location" } })).success, false, "a binding outside the data roots");
  assert.equal(NodeSchema.safeParse(node({ visibleWhen: "content.events" })).success, true, "visibility is a data path");
  assert.equal(NodeSchema.safeParse(node({ visibleWhen: "window.location" })).success, false, "visibility cannot read outside data roots");
  assert.equal(NodeSchema.safeParse(node({ hidden: true })).success, true, "a page editor can hide a node");
  assert.equal(NodeSchema.safeParse(node({ hidden: false })).success, false, "hidden is represented only when enabled");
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
  assert.equal(isVisibleValue([]), false);
  assert.equal(isVisibleValue({}), false);
  assert.equal(isVisibleValue("  "), false);
  assert.equal(isVisibleValue([{ slug: "event" }]), true);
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
  for (const path of ["/projects", "/projects/", "/about", "/experience", "/contact", "/events"]) {
    const page = resolveRoute(site.routes, path, scope, site.notFound);
    assert.equal(page.redirect, undefined, path);
    assert.equal(page.match.route.page, path.replace(/\/$/, "").slice(1), path);
  }
  const eventsRoute = site.routes.find((route) => route.path === "/events");
  assert.equal(eventsRoute.visibleWhen, "content.events");
  const noEvents = resolveRoute(site.routes, "/events", { content: createPortfolioRepository(realDocument).portfolio }, site.notFound);
  assert.equal(noEvents.match.route.page, "not-found", "an empty Field log leaves no public route");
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
  assert.match(html, /class="hero"/);
  assert.match(html, /id="work"/);
  assert.match(html, /<footer>/);
  assert.equal((html.match(/class="hero"/g) ?? []).length, 1, "the hero with an unsupported trigger is skipped");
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

test("a hidden page node and its children are omitted by the renderer", () => {
  const bundle = config();
  bundle.pages.home.children.splice(1, 0, {
    id: "hidden-section",
    type: "section",
    props: { anchor: "hidden" },
    hidden: true,
    children: [{ id: "hidden-heading", type: "section_header", props: { index: "99", eyebrow: "Hidden", title: "Never rendered" } }],
  });
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(bundle) }));
  assert.doesNotMatch(html, /id="hidden"|Never rendered/);
});

test("the engineering matrix renders accessible project links and separates tagged work from written evidence", () => {
  const html = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle: parseSiteBundle(config()) }));
  assert.match(html, /<table>[\s\S]*?<caption class="visually-hidden">Every layer, with evidence\.<\/caption>/);
  assert.match(html, /scope="col"[^>]*>Code Sentinel/);
  assert.match(html, /aria-label="Code Sentinel · Backend engineering · Independent services preserve clear data boundaries\. · Self-reported · View case study"/);
  assert.match(html, /href="\/projects\/code-sentinel"[^>]*data-status="written"/);
  assert.match(html, /data-status="tagged"/);
  assert.match(html, /class="engineering-matrix-mobile"/);
  assert.ok(html.indexOf('id="stack"') < html.indexOf('id="engineering"') && html.indexOf('id="engineering"') < html.indexOf('id="about"'));
  const about = config().pages.about.children[0].children.map((node) => node.type);
  assert.deepEqual(about, ["page_header", "principles", "engineering_matrix", "education"]);
});

test("the Field log renders the fixture and disappears with no events", () => {
  const bundle = parseSiteBundle(config());
  const fixtureHtml = renderToStaticMarkup(React.createElement(App, { store: storeFor(fixture), bundle }));
  assert.match(fixtureHtml, /id="events"/);
  assert.match(fixtureHtml, /Stream Hack 2025/);
  assert.match(fixtureHtml, /Platform Engineering Meetup/);
  assert.match(fixtureHtml, /View all events/);
  assert.match(fixtureHtml, /<a[^>]+href="\/events"[^>]*>Field log/);
  const emptyHtml = renderToStaticMarkup(React.createElement(App, { store: storeFor(realDocument), bundle }));
  assert.doesNotMatch(emptyHtml, /id="events"|Stream Hack 2025|View all events/);
  assert.doesNotMatch(emptyHtml, /href="\/events"/, "navbar and page links omit the empty route");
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
