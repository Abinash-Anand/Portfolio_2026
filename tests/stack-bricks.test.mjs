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
import { noAnalytics } from "../src/app/application/AnalyticsPort.ts";
import * as stackLayout from "../src/stackLayout.ts";
import * as educationMotion from "../src/educationMotion.ts";
import * as projectRoute from "../src/projectRoute.ts";
import { dampenWheelDelta, wheelPassThrough, wheelSoftRange } from "../src/useParallaxEngine.ts";

// Engineering Stack brick wall: the layout is a pure function of the normalized technologies data, and the unchanged
// component renders whatever that data contains. Motion-policy checks guard the reveal model against regressions.

const { layoutStackTiles, stackGrids, stackTileMotion } = stackLayout;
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
/** Renders another page's blocks in the home slot. Home lost the stack and the capability rows to How I engineer on
 * 2026-12-24 (designTaskList.md DS2); the stack matrix lives on About, the capability rows on Contact. */
const pageJson = (name) => JSON.parse(readFileSync(resolve(root, "config/pages", name + ".json"), "utf8"));
const renderAt = (path, document) => {
  const pages = Object.fromEntries(readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), pageJson(name.slice(0, -5))]));
  pages.home = { ...pages.home, children: pageJson(path.slice(1)).children };
  const bundle = parseSiteBundle({ site: JSON.parse(readFileSync(resolve(root, "config/site.json"), "utf8")), pages });
  return renderToStaticMarkup(React.createElement(App, { store: storeFor(document), bundle }));
};

/** The tiles in the rendered stack field, in document order. Matches each <li>'s own attributes and its index/name text
 * independently of the wrapper markup between them, so it survives presentational changes inside the tile. */
function renderedTiles(html) {
  // The stack matrix (stack_wall variant "matrix", 2026-12-16): one <button class="mx-tile"> per tool.
  const matrix = [...html.matchAll(/<button[^>]*class="mx-tile"[^>]*>[\s\S]*?<\/button>/g)].map(([tile]) => ({
    category: tile.match(/mx-cat">([^<]*)</)?.[1] ?? "",
    style: tile.match(/style="([^"]*)"/)?.[1] ?? "",
    number: Number(tile.match(/mx-idx">(\d+)</)?.[1]),
    name: tile.match(/mx-name">([^<]*)</)?.[1] ?? "",
  }));
  if (matrix.length) return matrix;
  const field = html.match(/<ul class="stack-field"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "";
  return [...field.matchAll(/<li class="stack-tile reveal"[^>]*>[\s\S]*?<\/li>/g)].map(([li]) => ({
    category: li.match(/data-category="([^"]*)"/)?.[1] ?? "",
    style: li.match(/style="([^"]*)"/)?.[1] ?? "",
    number: Number(li.match(/stack-tile-index">(\d+)</)?.[1]),
    name: li.match(/stack-tile-name">([^<]*)</)?.[1] ?? "",
  }));
}
// Generated items may give "used in" as text; the content model stores it as a list of places.
const withStack = groups => { const document = structuredClone(realDocument); document.technologies = groups.map(group => ({...group, items: group.items.map(item => typeof item.usedIn === "string" ? {...item, usedIn: [{label: item.usedIn}]} : item)})); return document; };
const names = count => Array.from({length: count}, (_, index) => ({name: ["Go", "Docker", "TypeScript", "Kubernetes", "PostgreSQL", "Automated testing", "WebSockets", "CI / CD", "React", "Observability"][index % 10] + (index >= 10 ? ` ${index}` : ""), usedIn: `project ${index}`}));
const chunk = (items, size) => Array.from({length: Math.ceil(items.length / size)}, (_, index) => ({label: `category ${index + 1}`, items: items.slice(index * size, index * size + size)}));

// --- Layout ---------------------------------------------------------------------------------------------------------

function rows(tiles, key) {
  const result = []; let row = []; let total = 0;
  for (const tile of tiles) {
    row.push(tile); total += tile.spans[key];
    if (total === stackGrids[key].columns) { result.push(row); row = []; total = 0; }
    else assert.ok(total < stackGrids[key].columns, `a row of the ${key} grid overflows its columns`);
  }
  assert.equal(row.length, 0, `the ${key} grid ends with an incomplete row`);
  return result;
}

test("the layout fills every row of all three grids exactly, for any number of skills", () => {
  for (const count of [1, 2, 3, 4, 5, 7, 10, 13, 20, 30, 41, 80, 200]) {
    const tiles = layoutStackTiles(chunk(names(count), 6));
    assert.equal(tiles.length, count);
    for (const key of ["lg", "md", "sm"]) {
      rows(tiles, key);
      for (const tile of tiles) assert.ok(Number.isInteger(tile.spans[key]) && tile.spans[key] >= stackGrids[key].min, `${key} span of "${tile.name}" at ${count} skills`);
    }
  }
});

test("the layout is deterministic and preserves order, names, categories and references", () => {
  const groups = chunk(names(37), 8);
  assert.deepEqual(layoutStackTiles(groups), layoutStackTiles(structuredClone(groups)));
  const tiles = layoutStackTiles(groups);
  assert.deepEqual(tiles.map(tile => tile.name), groups.flatMap(group => group.items.map(item => item.name)));
  assert.deepEqual(tiles.map(tile => tile.category), groups.flatMap(group => group.items.map(() => group.label)));
  assert.deepEqual(tiles.map(tile => tile.usedIn), groups.flatMap(group => group.items.map(item => item.usedIn)));
  assert.deepEqual(tiles.map(tile => tile.index), tiles.map((_, index) => index));
});

test("tile widths follow the content and neighbouring rows are staggered like brickwork", () => {
  const tiles = layoutStackTiles(chunk(names(45), 10));
  const widest = Math.max(...tiles.map(tile => tile.spans.lg)), narrowest = Math.min(...tiles.map(tile => tile.spans.lg));
  assert.ok(widest > narrowest, "tiles must not all be the same size");
  const longest = tiles.filter(tile => tile.name.length > 12).map(tile => tile.spans.lg), shortest = tiles.filter(tile => tile.name.length <= 4).map(tile => tile.spans.lg);
  assert.ok(Math.min(...longest) >= Math.max(...shortest) - 1 && Math.max(...longest) > Math.max(...shortest), "long names must be allotted more width than short ones");
  for (const key of ["lg", "md"]) {
    const grid = rows(tiles, key);
    const seams = row => { let position = 0; return row.slice(0, -1).map(tile => (position += tile.spans[key])); };
    const clashes = grid.slice(1).reduce((total, row, index) => total + seams(row).filter(position => seams(grid[index]).includes(position)).length, 0);
    assert.ok(clashes <= Math.ceil(grid.length / 10), `${key}: ${clashes} aligned seams in ${grid.length} rows`);
  }
  const real = layoutStackTiles(realDocument.technologies);
  for (const key of ["lg", "md"]) {
    const grid = rows(real, key);
    const seams = row => { let position = 0; return row.slice(0, -1).map(tile => (position += tile.spans[key])); };
    grid.slice(1).forEach((row, index) => assert.deepEqual(seams(row).filter(position => seams(grid[index]).includes(position)), [], `${key}: rows ${index} and ${index + 1} of the real data share a seam`));
  }
});

test("very long skill names get wider tiles and never produce an overflowing row", () => {
  const tiles = layoutStackTiles([{label: "x", items: [{name: "A".repeat(60), usedIn: "u"}, {name: "Go", usedIn: "u"}, {name: "B".repeat(30), usedIn: "u"}]}]);
  rows(tiles, "lg"); rows(tiles, "md"); rows(tiles, "sm");
  assert.ok(tiles[0].spans.lg >= 5 && tiles[0].spans.sm === 2 && tiles[0].spans.md >= 4);
});

// --- Data-genericity through the unchanged component -----------------------------------------------------------------

test("the stack renders exactly the technologies in the data, with their categories, order and references", () => {
  const html = renderAt("/about", realDocument);
  const tiles = renderedTiles(html);
  const expected = realDocument.technologies.flatMap(group => group.items.map(item => ({category: group.label, name: item.name})));
  assert.equal(tiles.length, expected.length);
  assert.deepEqual(tiles.map(({category, name}) => ({category, name})), expected);
  assert.deepEqual(tiles.map(tile => tile.number), tiles.map((_, index) => index + 1));
  assert.deepEqual([...new Set(tiles.map(tile => tile.category))], realDocument.technologies.map(group => group.label));
  // Each tool names where it was used: in the wall's tile, or in the matrix tile's screen-reader text.
  for (const item of storeFor(realDocument).portfolio.technologies.flatMap(group => group.items)) assert.ok(html.includes(`<b>${item.usedIn}</b>`) || html.includes(`visually-hidden">${item.usedIn}<`), item.usedIn);
  assert.ok(!/class="stack-group/.test(html), "the former multi-column stack markup must be gone");
});

test("data-only changes to the stack change the field with no component change: add, remove, reorder, recategorise, scale", () => {
  const base = realDocument.technologies;
  const nameList = document => renderedTiles(renderAt("/about", document)).map(tile => `${tile.category}/${tile.name}`);
  const baseline = nameList(withStack(base));
  const added = structuredClone(base); added[0].items.push({name: "Added Technology", usedIn: [{label: "Added Project"}]});
  assert.deepEqual(nameList(withStack(added)), [...baseline.slice(0, base[0].items.length), `${base[0].label}/Added Technology`, ...baseline.slice(base[0].items.length)]);
  assert.ok(renderAt("/about", withStack(added)).includes("Added Project"));
  const removed = structuredClone(base); const [gone] = removed[1].items.splice(1, 1);
  assert.equal(nameList(withStack(removed)).length, baseline.length - 1);
  assert.ok(!nameList(withStack(removed)).includes(`${base[1].label}/${gone.name}`));
  const reordered = structuredClone(base); reordered[0].items.reverse();
  assert.deepEqual(nameList(withStack(reordered)).slice(0, base[0].items.length), [...baseline.slice(0, base[0].items.length)].reverse());
  const recategorised = structuredClone(base); const [moved] = recategorised[0].items.splice(0, 1); recategorised[2].items.unshift(moved);
  const result = renderedTiles(renderAt("/about", withStack(recategorised)));
  assert.equal(result.find(tile => tile.name === moved.name).category, base[2].label);
  const renamed = structuredClone(base); renamed[3].label = "Renamed Category";
  assert.ok(renderedTiles(renderAt("/about", withStack(renamed))).some(tile => tile.category === "Renamed Category"));
  for (const count of [10, 20, 30, 45, 80]) {
    const tiles = renderedTiles(renderAt("/about", withStack(chunk(names(count), 7))));
    assert.equal(tiles.length, count);
    assert.deepEqual(tiles.map(tile => tile.number), Array.from({length: count}, (_, index) => index + 1));
  }
  assert.equal(renderedTiles(renderAt("/about", withStack([]))).length, 0);
});

test("neither the component nor the layout contains a skill, category or project name", () => {
  const prohibited = new Set([...realDocument.technologies, ...fixture.technologies].flatMap(group => [group.label, ...group.items.flatMap(item => [item.name, ...item.usedIn.map(use => use.label ?? use.project)])]).map(value => value.toLowerCase()));
  for (const path of ["src/App.tsx", "src/stackLayout.ts"]) {
    const parsed = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    (function inspect(node) {
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !ts.isImportDeclaration(node.parent)) assert.ok(!prohibited.has(node.text.toLowerCase()), `${path} hard-codes "${node.text}"`);
      ts.forEachChild(node, inspect);
    })(parsed);
  }
  assert.ok(!/^import .*(portfolio\.json|fixtures)/m.test(read("src/stackLayout.ts")));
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

// `StackWall`'s per-tile keyframes are computed by the pure `stackTileMotion()` (stackLayout.ts) from each tile's
// index/column and are bounds-checked directly against it below. `Education`'s two chapters are a genuine crossfade
// (one is always more emphasised), checked against `educationChapterMotion()` below. The case study
// (`CaseStudyView`, `ArchitectureDiagram`) scrolls inside the overlay with its own, larger choreography.
const computedOrOverlay = ["CaseStudyView", "ArchitectureDiagram", "StackWall", "Education"];

test("stack tile assembly motion stays within the structural travel/opacity bounds, for any tile count", () => {
  // `Stack` is exempted from the two generic structural-layer tests above (its keyframes are computed per tile,
  // not literal JSX attributes) -- this test enforces the exact same invariants directly against the pure
  // `stackTileMotion()` function instead: <=60px travel per axis, no scale/rotate (not even an attribute for it
  // exists), opacity resting at 1 with a >=0.2 floor, and a 3-point entry/middle/exit keyframe shape.
  const floor = 0.2;
  const real = layoutStackTiles(realDocument.technologies);
  assert.ok(real.length > 10, "expected the real stack to have enough tiles to meaningfully check");
  for (const tiles of [real, layoutStackTiles(chunk(names(45), 9)), layoutStackTiles(chunk(names(3), 2))]) {
    for (const tile of tiles) {
      const motion = stackTileMotion(tile);
      // Keyframes are "progress:value" stops (src/engine/keyframes.ts). Since the UI/UX pass (2026-12-07) tiles settle
      // while entering and then hold, so a tile already read stays put: assembled from the middle of its pass onward.
      const stops = (raw) => raw.split(",").map((part) => part.trim().split(":").map(Number));
      for (const [axis, raw] of [["x", motion.x], ["y", motion.y]]) {
        const frames = stops(raw);
        assert.ok(frames.length >= 3 && frames.every((stop) => stop.length === 2 && stop.every(Number.isFinite)), `tile ${tile.index} ${axis}: must be numeric progress:value stops`);
        assert.ok(frames.filter(([at]) => at >= 0.25).every(([, value]) => value === 0), `tile ${tile.index} ${axis}: must be assembled (0) from a quarter of its pass onward`);
        assert.ok(frames.every(([, value]) => Math.abs(value) <= 60), `tile ${tile.index} ${axis}: travels more than the 60px structural ceiling`);
      }
      const opacityFrames = stops(motion.opacity);
      assert.ok(opacityFrames.filter(([at]) => at >= 0.25).every(([, value]) => value === 1), `tile ${tile.index} opacity: must rest at full opacity once entered`);
      assert.ok(opacityFrames.every(([, value]) => value >= floor), `tile ${tile.index} opacity dips below the ${floor} readable floor`);
    }
  }
  assert.ok(!("scale" in stackTileMotion(real[0])) && !("rotate" in stackTileMotion(real[0])), "stack tile motion must never include scale or rotate");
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
  for (const selector of [".stack-tile.reveal", ".reveal .contact-actions"]) assert.ok(css.includes(selector), selector);
  assert.ok(css.includes(".experience-panel.is-entered"), "experience panel uses its own enter transition, not .reveal");
  assert.match(css, /\.service-row\[data-selected\]::before/);
  // The restrained expo-out curve is a motion token (config/theme.json) that the stylesheet references.
  assert.match(css, /var\(--ease-out\)/);
  assert.equal(JSON.parse(readFileSync(resolve(root, "config/theme.json"), "utf8")).motion.ease.out, "cubic-bezier(0.22, 1, 0.36, 1)");
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.reveal \*,\.reveal\{opacity:1!important/);
  assert.match(reduced, /\.stack-tile-name,\.stack-tile-ref\{transform:none!important\}/);
  // `.stack-tile-foot small{display:block}` outranks a bare `.stack-tile-ref`, so a bare display:none never applied and the
  // "Used in" label showed over the category in reduced motion (where `.reveal *` also forces opacity:1).
  const hide = ".stack-tile-foot .stack-tile-ref{display:none}";
  assert.equal(css.split(hide).length - 1, 2, "the reference is hidden at <=800px and in reduced motion with enough specificity");
  assert.ok(!css.replaceAll(hide, "").includes(".stack-tile-ref{display:none}"), "no hiding rule may use the bare, outranked selector");
  // The "used in" card (B06, M2.5) carries the card shadow token; no other shadow belongs to the stack.
  for (const forbidden of [/bounce|elastic|overshoot/i, /box-shadow:(?!var\(--shadow-preview\))/i, /border-radius:\s*(?!50%)\d/, /linear-gradient\([^)]*#[0-9a-f]{3,6}[^)]*(red|blue)/i]) assert.ok(!forbidden.test(css.slice(css.indexOf(".stack-field"), css.indexOf(".about {"))), `stack styles contain ${forbidden}`);
  // `wheel` itself is deliberately no longer in this prohibition: the engine now carries one narrow, pass-through-
  // by-default wheel listener for extreme-input dampening (see "extreme wheel input is dampened, not hijacked"
  // below for the invariants that replace this blanket ban). No scroll-jacking library or CSS scroll-snap exists.
  assert.ok(!/lenis|locomotive|scroll-snap/i.test(css + engine + appSource), "no scroll-jacking library or CSS scroll-snap must be introduced");
});

