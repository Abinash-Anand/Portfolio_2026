import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeWithPages, loadApp, presentationFiles } from "./helpers/app.mjs";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { validatePortfolioDocument } from "../src/app/application/portfolioContract.ts";
import { normalizePortfolio } from "../src/app/application/normalizePortfolio.ts";
import { noAnalytics } from "../src/app/application/AnalyticsPort.ts";
import * as educationMotion from "../src/educationMotion.ts";
import * as projectRoute from "../src/projectRoute.ts";
import { dampenWheelDelta, wheelPassThrough, wheelSoftRange } from "../src/useParallaxEngine.ts";

// Stack-by-depth rendering and motion-policy checks.

const { educationChapterMotion, educationIndicatorHeight, educationMarkerTravel } = educationMotion;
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

test("the stack shows three depth tiers and each tool's usage inline without hover controls", () => {
  const html = render(realDocument);
  assert.match(html, /What I work with, by depth\./);
  for (const label of ["Use daily", "Shipped with", "Familiar with"]) assert.ok(html.includes(`<h3 id="stack-tier-${label === "Use daily" ? "daily" : label === "Shipped with" ? "shipped" : "familiar"}">${label}</h3>`), label);
  for (const item of storeFor(realDocument).portfolio.technologies.flatMap(group => group.items)) {
    assert.ok(html.includes(`<b>${item.name}</b>`), item.name);
    if (item.usedIn) assert.ok(html.includes(`<span>${item.usedIn}</span>`), item.usedIn);
  }
  const stackMarkup = html.match(/<div class="stack-depths">([\s\S]*?)<\/div>/)?.[1] ?? "";
  assert.doesNotMatch(stackMarkup, /<button/);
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
  const decorative = /\b(hero-grid|hero-art|scroll-cue|project-overlay|contact-grid)\b/;
  const floor = 0.2;
  const structural = scrollLayers(computedOrOverlay).filter((layer) => "opacity" in layer.values && !decorative.test(layer.className));
  assert.ok(structural.length > 10, "expected structural content layers configured with scroll-opacity to be found");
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
  const decorative = /\b(hero-grid|hero-art|scroll-cue|project-visual-backdrop|project-art-layer|project-overlay|contact-grid|detail-art-layer)\b/;
  const travel = [];
  for (const { name, className, values } of scrollLayers(computedOrOverlay)) {
    if (decorative.test(className)) continue;
    for (const axis of ["x", "y"]) if (values[axis]) travel.push([name, axis, Math.max(...values[axis].split(",").map(value => Math.abs(Number(value))))]);
    assert.ok(!values.scale && !values.rotate, `${name}: a structural layer scales or rotates with scroll`);
  }
  assert.ok(travel.length > 15, "expected the structural layers to be found");
  for (const [layer, axis, amount] of travel) assert.ok(amount <= 60, `${layer} ${axis} travels ${amount}px`);
});

test("education chapter crossfade motion stays bounded, mirrors across the two chapters, and never settles both chapters equally dim", () => {
  // `EducationProgression` is exempted from the two generic structural-layer tests above for the reason noted there
  // -- this test enforces the equivalent invariants directly against the pure `educationChapterMotion()` function.
  const floor = 0.2;
  const foundation = educationChapterMotion(0);
  const depth = educationChapterMotion(1);
  for (const [role, motion] of [["foundation", foundation], ["depth", depth]]) {
    assert.ok(!("scale" in motion) && !("rotate" in motion), `${role}: education chapter motion must never include scale or rotate`);
    const opacityFrames = motion.opacity.split(",").map(Number);
    assert.equal(opacityFrames.length, 3, `${role} opacity: must be a 3-point entry,middle,exit keyframe`);
    assert.ok(opacityFrames.every(Number.isFinite), `${role} opacity: values must be numeric`);
    assert.ok(opacityFrames.every(frame => frame >= floor), `${role} opacity dips to ${Math.min(...opacityFrames)}, below the ${floor} readable floor`);
    assert.ok(opacityFrames.some(frame => frame >= 0.9), `${role}: must reach near-full opacity somewhere in its range, so it is never permanently dim`);
    const yFrames = motion.y.split(",").map(Number);
    assert.equal(yFrames.length, 3, `${role} y: must be a 3-point entry,middle,exit keyframe`);
    assert.ok(yFrames.every(frame => Math.abs(frame) <= 20), `${role} y travels ${Math.max(...yFrames.map(Math.abs))}px, above the small ceiling this subtle layer should use`);
  }
  // The two chapters must be true mirrors of each other -- one emphasized exactly where the other recedes -- not
  // independently authored curves that could drift out of sync with each other.
  const foundationOpacity = foundation.opacity.split(",").map(Number);
  const depthOpacityReversed = depth.opacity.split(",").map(Number).reverse();
  assert.deepEqual(foundationOpacity, depthOpacityReversed, "the depth chapter's opacity curve must be the exact mirror of the foundation chapter's");
  assert.equal(foundationOpacity[0], 1, "foundation must start fully emphasized (progress 0 = foundation active)");
  assert.equal(depth.opacity.split(",").map(Number)[2], 1, "depth must end fully emphasized (progress 1 = depth active)");

  const markerFrames = educationMarkerTravel.split(",").map(Number);
  assert.equal(markerFrames.length, 3, "education marker travel must be a 3-point entry,middle,exit keyframe");
  assert.equal(markerFrames[0], 0, "the progression marker starts at the foundation end of its track");
  assert.equal(markerFrames[2], educationIndicatorHeight, "the progression marker ends at the depth end of its track");
  assert.equal(markerFrames[1], educationIndicatorHeight / 2, "the progression marker passes the track's midpoint exactly halfway through the scroll range");
  assert.ok(educationIndicatorHeight > 0 && educationIndicatorHeight <= 220, "the progression indicator should stay a subtle, editorial-scale element, not a tall UI widget");
});

test("reveals are enter-triggered once; reduced motion and the capability hold state are covered by the stylesheet", () => {
  const engine = engineSource;
  assert.match(engine, /reveals\.unobserve\(entry\.target\)/);
  assert.ok(!/classList\.remove\(["']is-visible["']\)/.test(engine + appSource), "a reveal must never be reversed");
  // Experience no longer participates in the shared enter-once `.reveal` system: it's a discrete, scroll-stepped
  // sequence (IntersectionObserver-driven active index, same technique as ProjectDetail's chapter progress) with
  // its own transition classes, not a one-time fade-in.
  for (const selector of [".stack-tier-list", ".reveal .contact-actions"]) assert.ok(css.includes(selector), selector);
  assert.ok(css.includes(".experience-panel.is-entered"), "experience panel uses its own enter transition, not .reveal");
  assert.match(css, /\.service-row\[data-selected\]::before/);
  // The restrained expo-out curve is a motion token (config/theme.json) that the stylesheet references.
  assert.match(css, /var\(--ease-default\)/);
  assert.equal(JSON.parse(readFileSync(resolve(root, "config/theme.json"), "utf8")).motion.ease.default, "cubic-bezier(0.16, 1, 0.3, 1)");
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.reveal \*,\.reveal\{opacity:1!important/);
  for (const forbidden of [/bounce|elastic|overshoot/i, /box-shadow/i, /border-radius:\s*(?!50%)\d/, /linear-gradient\([^)]*#[0-9a-f]{3,6}[^)]*(red|blue)/i]) assert.ok(!forbidden.test(css.slice(css.indexOf(".stack-depths"), css.indexOf(".about {"))), `stack styles contain ${forbidden}`);
  // `wheel` itself is deliberately no longer in this prohibition: the engine now carries one narrow, pass-through-
  // by-default wheel listener for extreme-input dampening (see "extreme wheel input is dampened, not hijacked"
  // below for the invariants that replace this blanket ban). No scroll-jacking library or CSS scroll-snap exists.
  assert.ok(!/lenis|locomotive|scroll-snap/i.test(css + engine + appSource), "no scroll-jacking library or CSS scroll-snap must be introduced");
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

test("the capability row holds its inversion while its detail is open", () => {
  const document = structuredClone(realDocument);
  const html = render(document);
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

test("project rows are real links to their case-study route", () => {
  const html = renderToStaticMarkup(React.createElement(App, {store: storeFor(fixture), bundle: homeWithPages(load, "projects")}));
  const rows = [...html.matchAll(/<a class="project-row reveal" href="([^"]+)"/g)].map(([, href]) => href);
  const slugs = storeFor(fixture).portfolio.projects.map((project) => project.metadata.slug);
  assert.deepEqual(rows, slugs.map((slug) => projectRoute.projectPath("/", slug)));
  assert.doesNotMatch(html, /<button class="project-row/);
  assert.match(appSource, /event\.button !== 0 \|\| event\.metaKey \|\| event\.ctrlKey \|\| event\.shiftKey \|\| event\.altKey/, "modified clicks must keep native link behaviour");
  const rewrites = JSON.parse(read("vercel.json")).rewrites;
  assert.deepEqual(rewrites.slice(-2), [{source: "/projects/:path*", destination: "/index.html"}, {source: "/events/:path*", destination: "/index.html"}], "case-study and event URLs fall back to the app");
  // Only the dashboard API is proxied, and only to an https Render service; it comes before the app fallbacks.
  for (const rule of rewrites.slice(0, -2)) {
    assert.equal(rule.source, "/api/:path*");
    assert.match(rule.destination, /^https:\/\/[a-z0-9-]+\.onrender\.com\/api\/:path\*$/);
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
  assert.match(html, /<h2 class="detail-title">Code Sentinel<\/h2>/);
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
