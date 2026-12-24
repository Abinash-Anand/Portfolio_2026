import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseSiteBundle } from "../src/schema/site.ts";
import { loadApp, presentationFiles } from "./helpers/app.mjs";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
import { normalizePortfolio } from "../src/app/application/normalizePortfolio.ts";
import { noAnalytics } from "../src/app/application/AnalyticsPort.ts";
import * as projectRoute from "../src/projectRoute.ts";
import { dampenWheelDelta, inertiaStep, inertiaTime, wheelPassThrough, wheelSoftRange } from "../src/useParallaxEngine.ts";

// Stack-by-depth rendering and motion-policy checks.

const root = resolve(import.meta.dirname, "..");
const read = path => readFileSync(resolve(root, path), "utf8");
const fixture = JSON.parse(read("fixtures/portfolio.fixture.json"));
const realDocument = JSON.parse(read("portfolio.json"));
const css = read("src/index.css");
// All presentation code (shell, engine, registry, components) — the old single App.tsx, now split by responsibility.
const presentation = presentationFiles();
const appSource = presentation.map(({ source }) => source).join("\n");
const engineSource = read("src/useParallaxEngine.ts");

const storeFor = document => new PortfolioStore(createPortfolioRepository(document));
const { App, load } = loadApp(storeFor(fixture));
const CaseStudy = load("src/blocks/CaseStudy.tsx").caseStudy.component;
const noActions = { emit: () => {}, href: () => undefined, link: () => () => {} };
const render = document => renderToStaticMarkup(React.createElement(App, {store: storeFor(document)}));
/** Renders another page's blocks in the home slot. Home lost the stack and the capability rows to How I engineer on
 * 2026-12-24 (designTaskList.md DS2); the stack matrix lives on About, the capability rows on Contact. */
const pageJson = (name) => JSON.parse(readFileSync(resolve(root, "config/pages", name + ".json"), "utf8"));
const renderAt = (path, document) => {
  const pages = Object.fromEntries(readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), pageJson(name.slice(0, -5))]));
  pages.home = { ...pages.home, children: pageJson(path.slice(1)).children };
  const bundle = parseSiteBundle({ site: JSON.parse(readFileSync(resolve(root, "config/site.json"), "utf8")), pages });
  return renderToStaticMarkup(React.createElement(App, { store: storeFor(document), bundle }));
};

test("stack tools default to shipped and preserve explicitly selected depth", () => {
  const copy = structuredClone(realDocument);
  const items = copy.technologies.flatMap(group => group.items);
  const legacy = items[0];
  delete legacy.depth;
  items[1].depth = "daily";
  items[2].depth = "familiar";
  const view = normalizePortfolio(validatePortfolioDocument(copy));
  const rendered = view.technologies.flatMap(group => group.items);
  assert.equal(rendered[0].depth, "shipped");
  assert.equal(rendered[1].depth, "daily");
  assert.equal(rendered[2].depth, "familiar");
  copy.technologies[0].items[1].depth = "expert";
  assert.throws(() => validatePortfolioDocument(copy), /depth/);
});

test("technology depth is editable through a declarative optional dashboard select", async () => {
  const { sectionForms } = await import("../admin/forms/sections.ts");
  const technologies = sectionForms.find(form => form.key === "technologies");
  const itemList = technologies.root.fields.find(field => field.key === "items");
  const depth = itemList.fields.find(field => field.key === "depth");
  assert.deepEqual(depth.options, [["daily", "Use daily"], ["shipped", "Shipped with"], ["familiar", "Familiar with"]]);
  assert.equal(depth.optional, true);
});
// --- Motion policy ----------------------------------------------------------------------------------------------------

// 2026-10-02 (this change): the "focused motion refinement" pass (c1e5452) removed all scroll-mapped opacity from
// structural content, leaving only a one-time enter reveal. The user explicitly asked for that depth restored across
// the whole flow (incoming sections settling in, previous sections subtly receding). Structural layers may again
// carry a 3-point data-opacity keyframe, composed multiplicatively with the unchanged one-time --reveal-opacity (see
// `.scroll-layer` in index.css), so a layer still only becomes visible once (never stranded, never replayed) and then
// continues to respond to scroll position for depth. This test now guards the *restraint* of that restoration instead
// of forbidding it outright: every structural opacity curve must rest at full visibility (middle keyframe === 1) and
// must never dip below a readable floor, so the effect stays "subtle" rather than causing content to disappear.
/**
 * Every scroll layer declared in the presentation code: the `m.layer({...})` call (src/engine/motion.ts) on a JSX
 * element, with that element's class names and each keyframe property's literal value (or null for expressions).
 * Components named in `exempt` compute their keyframes (checked against their pure functions below) or live in the
 * case-study overlay, which has its own scroll context.
 */
function scrollLayers(exempt) {
  const layers = [];
  for (const { path, source } of presentation) {
    const parsed = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const classNameOf = (element) => {
      const attribute = element.attributes.properties.find((property) => ts.isJsxAttribute(property) && property.name.text === "className");
      const initializer = attribute?.initializer;
      if (!initializer) return "";
      if (ts.isStringLiteral(initializer)) return initializer.text;
      const expression = initializer.expression;
      if (expression && ts.isCallExpression(expression)) return expression.arguments.filter(ts.isStringLiteral).map((argument) => argument.text).join(" ");
      return initializer.getText();
    };
    (function inspect(node, skipped) {
      const nowSkipped = skipped || ((ts.isFunctionDeclaration(node) && exempt.includes(node.name?.text)));
      if (!nowSkipped && (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node))) {
        for (const property of node.attributes.properties) {
          if (!ts.isJsxSpreadAttribute(property) || !ts.isCallExpression(property.expression)) continue;
          const call = property.expression;
          if (!ts.isPropertyAccessExpression(call.expression) || call.expression.name.text !== "layer") continue;
          const spec = call.arguments[0];
          const values = Object.fromEntries(spec.properties.filter(ts.isPropertyAssignment).map((entry) => [entry.name.text, ts.isStringLiteral(entry.initializer) ? entry.initializer.text : null]));
          layers.push({ name: `${path} ${node.tagName.getText()}.${classNameOf(node)}`, className: classNameOf(node), values });
        }
      }
      ts.forEachChild(node, (child) => inspect(child, nowSkipped));
    })(parsed, false);
  }
  return layers;
}

// `Education`'s two chapters are a genuine crossfade
// (one is always more emphasised), checked against `educationChapterMotion()` below. The case study
// (`CaseStudyView`, `ArchitectureDiagram`) scrolls inside the overlay with its own, larger choreography.
const computedOrOverlay = ["CaseStudyView", "ArchitectureDiagram", "StackWall", "Education"];

test("content layers may carry a subtle scroll-mapped opacity that settles at full visibility and never drops below a readable floor", () => {
  const decorative = /\b(hero-grid|hero-art|hero-shade|scroll-cue|project-overlay|contact-grid)\b/;
  const floor = 0.2;
  // Since the makeover (B00) text no longer fades with scroll at all (masked reveal instead); layers that still carry a
  // scroll opacity must keep to the floor and rest at full visibility.
  const structural = scrollLayers(computedOrOverlay).filter((layer) => "opacity" in layer.values && !decorative.test(layer.className));
  assert.ok(structural.length > 0, "expected the remaining scroll-opacity layers to be found");
  for (const { name, values } of structural) {
    const raw = values.opacity;
    assert.notEqual(raw, null, `${name}: opacity must be a static literal so it can be checked`);
    const frames = raw.split(",").map(Number);
    assert.equal(frames.length, 3, `${name}: opacity must be a 3-point entry,middle,exit keyframe`);
    assert.ok(frames.every(Number.isFinite), `${name}: opacity values must be numeric`);
    assert.equal(frames[1], 1, `${name}: must rest at full opacity (middle keyframe) so revealed content is never stranded dim`);
    assert.ok(frames.every(frame => frame >= floor), `${name}: opacity dips to ${Math.min(...frames)}, below the ${floor} readable floor`);
  }
});

test("structural parallax travel is small, and no content layer scales or rotates with scroll", () => {
  // hero-stage and hero-shade: the pinned hero's stage settling to 0.92 under the rising sheet (B01, M2.1).
  // project-scene-title/-cover: the scrubbed project scenes' title slide and frame settle (B02A, M2.2).
  // contact-title: the finale headline settling from 0.96 (B09, M2.9). cs-next-title: the case study's next title (B03).
  // event-photo-zoom, cs-visual-image: photos settling from a slight zoom inside their clipping frame (motion pass
  // 2026-12-07); media only, never text.
  // project-scene-ghost, experience-ghost: outline numbers and years far behind the content (cinematic pass 2026-12-23,
  // owner approved); aria-hidden, never content.
  const decorative = /\b(hero-grid|hero-art|hero-stage|hero-shade|project-scene-ghost|experience-ghost|project-scene-title|project-scene-cover|contact-title|cs-next-title|event-photo-zoom|cs-visual-image|scroll-cue|project-visual-backdrop|project-art-layer|project-overlay|contact-grid|detail-art-layer)\b/;
  const travel = [];
  // Keyframes are "a,b,c" or "progress:value" stops (src/engine/keyframes.ts); travel is the largest value either way.
  const amounts = (raw) => raw.split(",").map((part) => Math.abs(Number(part.includes(":") ? part.split(":")[1] : part)));
  for (const { name, className, values } of scrollLayers(computedOrOverlay)) {
    if (decorative.test(className)) continue;
    for (const axis of ["x", "y"]) if (values[axis]) travel.push([name, axis, Math.max(...amounts(values[axis]))]);
    assert.ok(!values.scale && !values.rotate, `${name}: a structural layer scales or rotates with scroll`);
  }
  assert.ok(travel.length > 15, "expected the structural layers to be found");
  for (const [layer, axis, amount] of travel) assert.ok(amount <= 60, `${layer} ${axis} travels ${amount}px`);
});

test("extreme wheel input is dampened, not hijacked: pass-through below threshold, bounded and progressive above it", () => {
  // Below the pass-through threshold, every wheel event must be numerically untouched -- slow/normal/fast scrolling
  // stays byte-identical native behavior. This is the core guarantee replacing the old blanket "no wheel" ban.
  for (const value of [0, 1, -1, 40, 159.9, 160, -160]) assert.equal(dampenWheelDelta(value), value, `${value}px must pass through unmodified`);
  // Above the threshold, the output must shrink relative to the input (real damping), grow monotonically with the
  // input (more extreme input never produces less scroll -- "progressive", not erratic), stay strictly below the
  // asymptotic ceiling (never a hard cap, approached but not reached), and preserve direction.
  const samples = [161, 200, 300, 500, 800, 1200, 2000, 5000, 20000];
  let previous = wheelPassThrough;
  for (const raw of samples) {
    const dampened = dampenWheelDelta(raw);
    assert.ok(dampened < raw, `${raw}px must be reduced, got ${dampened}`);
    assert.ok(dampened > previous, `damping must grow monotonically with input (${raw}px gave ${dampened}, previous was ${previous})`);
    assert.ok(dampened <= wheelPassThrough + wheelSoftRange, `${raw}px must never exceed the asymptotic ceiling`);
    previous = dampened;
    assert.equal(dampenWheelDelta(-raw), -dampened, `damping must be sign-preserving for ${raw}px`);
  }
  // Even extreme input must still contribute meaningful forward scroll (a user doing several aggressive flicks must
  // still reach the bottom of the page quickly) -- never collapses toward zero.
  assert.ok(dampenWheelDelta(5000) > wheelPassThrough * 2, "extreme input must still produce substantially more scroll than the pass-through threshold alone");
  // Within any realistic wheel/trackpad range the curve is genuinely asymptotic (approached, never reached) -- the
  // exact ceiling is only reachable at astronomical, physically-impossible input where float precision underflows.
  assert.ok(dampenWheelDelta(5000) < wheelPassThrough + wheelSoftRange, "realistic extreme input must stay strictly below the ceiling, proving the curve is asymptotic, not a hard cap at a lower value");

  // Structural checks on the listener itself: registered non-passive (required for preventDefault), bypasses
  // pinch-zoom and the overlay's own nested scroll container, and never upgrades its programmatic scrollBy to the
  // page's CSS smooth-scroll behavior (which would reintroduce the exact "doesn't solve continuous wheel momentum"
  // problem this feature exists to fix).
  assert.match(engineSource, /addEventListener\(["']wheel["'],\s*onWheel,\s*\{\s*passive:\s*false\s*\}\)/);
  assert.match(engineSource, /event\.ctrlKey\)\s*return/);
  assert.match(engineSource, /overlay-scroll/);
  assert.match(engineSource, /scrollBy\(\{\s*top:\s*dampenWheelDelta\(raw\),\s*behavior:\s*["']instant["']\s*\}\)/);
  // "auto" would silently defer to the page's own CSS scroll-behavior (smooth), reintroducing exactly the animated,
  // laggy jump this feature exists to avoid -- "instant" is required, not merely conventional.
  assert.ok(!/scrollBy\(\{[^}]*behavior:\s*["']auto["']/.test(engineSource), "the damped scrollBy must never use behavior: \"auto\", which defers to CSS scroll-behavior");
});

test("wheel inertia eases towards the target, settles, and stays inside the engine's one loop (owner exception 2026-12-23)", () => {
  // Exponential approach: monotonic, never overshoots, lands exactly on the target once within half a pixel.
  let current = 0;
  let frames = 0;
  while (current !== 600 && frames < 200) {
    const next = inertiaStep(current, 600, 1000 / 60);
    assert.ok(next > current && next <= 600, `step ${frames} must move forward without overshooting`);
    current = next;
    frames++;
  }
  assert.equal(current, 600, "the glide must settle on its target");
  assert.ok(frames * (1000 / 60) < inertiaTime * 10, "a 600 px glide must settle within ten time constants");
  assert.equal(inertiaStep(300, 0, 16), 300 - 300 * (1 - Math.exp(-16 / inertiaTime)), "upwards glides use the same curve");
  // Structural: the glide is stepped in the engine's render (no second loop), writes instantly (never CSS smooth),
  // honours reduced motion and open overlays, leaves sideways gestures and nested scrollers native, and any scroll it
  // did not make (keys, scrollbar, touch, router) ends it.
  assert.match(engineSource, /glide\.current = inertiaStep\(glide\.current, glide\.target, elapsed\)/);
  assert.match(engineSource, /scrollTo\(\{ top: glide\.current, behavior: "instant" \}\)/);
  assert.match(engineSource, /if \(reducedMotion\.matches \|\| document\.body\.classList\.contains\("overlay-open"\)\) glide = null/);
  assert.match(engineSource, /!reducedMotion\.matches && !sideways && raw !== 0 && !nestedScroller\(event\.target, raw\)/);
  assert.match(engineSource, /Math\.abs\(window\.scrollY - glideWritten\) > 3\) glide = null/);
  for (const name of ["keydown", "pointerdown", "touchstart"]) assert.match(engineSource, new RegExp(`addEventListener\\("${name}", endGlide`));
  assert.equal((engineSource.match(/requestAnimationFrame\(/g) ?? []).length, 1, "the engine keeps a single requestAnimationFrame loop");
});

test("the capability row holds its inversion while its detail is open", () => {
  const document = structuredClone(realDocument);
  const html = renderAt("/contact", document);
  assert.equal((html.match(/class="service-row reveal"/g) ?? []).length, document.services.length);
  assert.match(appSource, /data-selected=\{selectedId === service\.id \? "" : undefined\}/);
});

test("service-row's className is never recomputed by selection, so React cannot clobber the engine's imperative reveal class", () => {
  // Regression test for a real bug: clicking a capability made its row permanently disappear (stuck at
  // opacity:0, via `.service-row.reveal{opacity:0}`) while remaining fully clickable. Root cause: the shared
  // reveal system marks an element visible with a raw `entry.target.classList.add("is-visible")`, entirely
  // outside React's own tracking of that element's className. `is-selected` used to be toggled by changing the
  // className *string* itself (a template literal with a conditional segment); the moment React saw that string
  // change for the clicked row, it wrote a brand-new `className` attribute, silently discarding whatever classes
  // were already on the live DOM node -- including "is-visible". Because the reveal observer unobserves an
  // element after firing once (by design: a reveal must never be reversed), it never came back. The fix:
  // className must never change based on selection; the selected state is carried by a separate `data-selected`
  // attribute instead, which React diffs independently and can never clobber a classList.
  const services = presentation.find(({ path }) => path === "src/blocks/ServicesList.tsx").source;
  const className = /<button className=\{([^}]*)\}/.exec(services)?.[1] ?? /<button className="([^"]*)"/.exec(services)?.[1];
  assert.ok(className, "service-row has a className");
  assert.doesNotMatch(className, /selected|\?/, "service-row's className must never depend on selection (only on the static motion token)");
  assert.match(className, /^cx\("service-row", m\.reveal\)$|^service-row reveal$/, "service-row's className is the row class plus the motion token's reveal class");
  assert.ok(!/\.service-row\.is-selected/.test(css), "no leftover class-based selector for service-row selection, which would be clobbered the same way");
});

const renderDetail = (document, slug) => {
  const portfolio = storeFor(document).portfolio;
  const project = portfolio.projects.find(item => item.metadata.slug === slug);
  return renderToStaticMarkup(React.createElement(CaseStudy, {project, detail: portfolio.projectDetail, labels: portfolio.labels, actions: noActions}));
};

test("a project without architecture tiers keeps its graph diagram or its narrative flow, never both", () => {
  const withGraph = renderDetail(fixture, "northstar");
  assert.match(withGraph, /class="cs-diagram"/, "the graph-shaped case-study visual still renders");
  assert.ok(!withGraph.includes('class="cs-flow"'), "the narrative flow must not render beside a graph visual of the same system");
  const document = structuredClone(fixture);
  delete document.projects[0].metadata.tiers;
  delete document.projects[0].metadata.layers;
  const portfolio = storeFor(document).portfolio;
  const project = portfolio.projects.find(item => item.metadata.slug === "code-sentinel");
  const flowOnly = renderToStaticMarkup(React.createElement(CaseStudy, {project, detail: portfolio.projectDetail, labels: portfolio.labels, actions: noActions}));
  assert.match(flowOnly, /class="cs-flow"/, "a project without tiers or a graph visual keeps its narrative flow");
});

test("unauthored project metadata renders as absent, never as a literal field-name placeholder", () => {
  const document = structuredClone(fixture);
  const bare = document.projects[0];
  bare.metadata = {schemaVersion: 1, title: "bare-title"};
  const html = render(document) + renderDetail(document, bare.slug);
  for (const word of ["summary", "year", "category", "role", "problem", "constraints", "decision", "result"]) {
    assert.ok(!html.includes(`>${word}<`), `literal placeholder "${word}" rendered`);
  }
  assert.ok(!renderDetail(document, bare.slug).includes('class="architecture-flow"'), "no empty architecture strip without authored nodes");
});

// Project case-study routes: the URL names which project the existing overlay shows. Pure helpers, any base path.
test("project routes round-trip slugs under any base and reject everything else", () => {
  const { projectPath, slugFromPath, isProjectSpace } = projectRoute;
  for (const base of ["/", "/portfolio/"]) {
    for (const slug of ["synthgraph", "park-rabbit", "a b/ü"]) assert.equal(slugFromPath(base, projectPath(base, slug)), slug);
    assert.equal(slugFromPath(base, `${base}projects/synthgraph/`), "synthgraph", "a trailing slash addresses the same project");
    for (const pathname of [base, `${base}projects`, `${base}projects/`, `${base}projects/a/b`, `${base}other/synthgraph`, "/elsewhere/projects/x", `${base}projects/%E0%A4%A`]) {
      assert.equal(slugFromPath(base, pathname), null, pathname);
    }
    assert.equal(isProjectSpace(base, `${base}projects`), true);
    assert.equal(isProjectSpace(base, `${base}projects/a/b`), true);
    assert.equal(isProjectSpace(base, base), false);
  }
  assert.equal(projectPath("/", "a b"), "/projects/a%20b");
});

test("project scenes on home are real links to their case-study route", () => {
  const html = render(fixture);
  // Home renders one scene per project (M2.2); its title is the link (the Projects page keeps the row list).
  const rows = [...html.matchAll(/<h3 class="project-scene-title[^"]*"[^>]*><a href="([^"]+)"/g)].map(([, href]) => href);
  const slugs = storeFor(fixture).portfolio.projects.map((project) => project.metadata.slug);
  // The products come first; the events follow in the same strip (owner review 2026-12-24) and link to their own pages.
  assert.deepEqual(rows.filter((href) => !href.startsWith("/events/")), slugs.map((slug) => projectRoute.projectPath("/", slug)));
  assert.deepEqual(rows.slice(slugs.length), storeFor(fixture).portfolio.events.map((event) => `/events/${event.slug}`));
  assert.doesNotMatch(html, /<button class="project-row/);
  assert.match(appSource, /event\.button !== 0 \|\| event\.metaKey \|\| event\.ctrlKey \|\| event\.shiftKey \|\| event\.altKey/, "modified clicks must keep native link behaviour");
  const rewrites = JSON.parse(read("vercel.json")).rewrites;
  assert.deepEqual(rewrites.slice(-2), [{source: "/projects/:path*", destination: "/index.html"}, {source: "/events/:path*", destination: "/index.html"}], "case-study and event URLs fall back to the app");
  // Only the dashboard API is proxied (its /api routes, and /.well-known so MCP clients get JSON, not the site), and
  // only to an https Render service; it comes before the app fallbacks.
  for (const rule of rewrites.slice(0, -2)) {
    const path = rule.source === "/api/:path*" ? "api" : rule.source === "/.well-known/:path*" ? "\\.well-known" : null;
    assert.ok(path, `unexpected proxy ${rule.source}`);
    assert.match(rule.destination, new RegExp(`^https:\\/\\/[a-z0-9-]+\\.onrender\\.com\\/${path}\\/:path\\*$`));
  }
});

// Standard parts (redesign SPEC §2.1): cover, results, contents index, then brief → architecture (tiers + layer
// chapters) → decisions → principles → learnings; parts without content are left out, index entries included.
test("project detail renders the standard parts in order, each listed in the contents index", () => {
  const html = renderDetail(fixture, "code-sentinel");
  const parts = [...html.matchAll(/data-part="([^"]+)"/g)].map(([, id]) => id);
  const index = [...(html.match(/<nav class="cs-index"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "").matchAll(/data-to="([^"]+)"/g)].map(([, id]) => id);
  assert.deepEqual(index, parts, "every part and layer chapter has exactly one index entry, in reading order");
  assert.equal(parts[0], "brief");
  assert.ok(parts.indexOf("architecture") < parts.indexOf("frontend") && parts.indexOf("frontend") < parts.indexOf("backend"), "layer chapters follow Architecture in tier order");
  assert.match(html, /<h2 class="detail-title" style="--title-chars:8"><span class="cs-title-rise">Code Sentinel<\/span><\/h2>/);
  assert.match(html, /class="cs-planes/);
  assert.equal((html.match(/class="cs-plane[ "]/g) ?? []).length, 3, "one plane per tier, top first");
  for (const absent of ["principles"]) assert.ok(!parts.includes(absent), `${absent} has no content in the fixture, so it is left out`);
  const withPrinciple = structuredClone(fixture);
  withPrinciple.projects[0].metadata.principles = [{ statement: "Fail fast", where: "Backend", evidence: "Every rule rejects bad input before analysis." }];
  const portfolio = storeFor(withPrinciple).portfolio;
  const project = portfolio.projects.find(item => item.metadata.slug === "code-sentinel");
  const rendered = renderToStaticMarkup(React.createElement(CaseStudy, {project, detail: portfolio.projectDetail, labels: portfolio.labels, actions: noActions}));
  assert.match(rendered, /data-part="principles"/);
  assert.match(rendered, /Every rule rejects bad input before analysis\./);
});

test("the next project link points at the following listed project and wraps around", () => {
  const portfolio = storeFor(fixture).portfolio;
  const listed = portfolio.projects.filter(item => item.metadata.description);
  const last = listed.at(-1);
  const actions = { ...noActions, href: (trigger, payload) => trigger === "onNextOpen" ? `/projects/${payload.item.metadata.slug}` : undefined };
  const html = renderToStaticMarkup(React.createElement(CaseStudy, {project: last, detail: portfolio.projectDetail, labels: portfolio.labels, projects: portfolio.projects, results: portfolio.results, actions}));
  assert.match(html, new RegExp(`class="cs-next"[\\s\\S]*href="/projects/${listed[0].metadata.slug}"`));
});

test("the portfolio contract requires four chapter steps and questions", () => {
  for (const document of [fixture, realDocument]) {
    assert.equal(document.projectDetail.storySteps.length, 4);
    assert.equal(document.projectDetail.caseStudyLabels.questions.length, 4);
  }
  const five = structuredClone(fixture);
  five.projectDetail.storySteps = [...five.projectDetail.storySteps, "Result"];
  assert.throws(() => storeFor(five), /storySteps/);
});

// B03 (M3.1): a technical decision shows its title and decision; why and the alternatives open from a button.
test("case-study decisions open their reasoning from a toggle button", () => {
  const html = renderDetail(realDocument, "synthgraph");
  const toggles = [...html.matchAll(/<button type="button" class="cs-decision-toggle" aria-expanded="false" aria-controls="(cs-decision-more-[^"]+)">/g)];
  assert.ok(toggles.length > 0, "the real SynthGraph case study has decisions");
  for (const [, id] of toggles) assert.match(html, new RegExp(`<div class="cs-decision-more" id="${id}">`));
});
