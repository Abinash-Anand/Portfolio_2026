import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

// Products and events in one carousel (owner, 2026-12-24, mockup "Products and events carousel"): the curved work
// strip stays as it is; a Products · Events switch above it swaps the cards, and events open their own page.
const read = (path) => readFileSync(resolve(import.meta.dirname, "..", path), "utf8").replace(/\r\n/g, "\n");

test("home binds events to the work carousel, with the switch copy and the event action in JSON", () => {
  const home = JSON.parse(read("config/pages/home.json"));
  let node;
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      if (value.id === "project-scenes") node = value;
      Object.values(value).forEach(walk);
    }
  };
  walk(home);
  assert.equal(node.props.variant, "curve");
  assert.equal(node.bind.events, "content.events");
  assert.deepEqual(Object.keys(node.props.sourceLabels), ["group", "products", "events", "previous", "next"]);
  assert.ok(node.actions.some((action) => action.trigger === "onEventOpen" && action.to === "/events/{$item.slug}"));
  assert.ok(node.actions.some((action) => action.trigger === "onItemOpen"), "products still open their case study");
});

test("the props schema takes events and the switch labels, both optional", () => {
  const source = read("src/blocks/ProjectScenes.tsx");
  assert.match(source, /events: entities<PortfolioEvent>\(\)\.optional\(\)/);
  assert.match(source, /sourceLabels: z\.object\(\{ group: text, products: text, events: text, previous: text, next: text \}\)\.optional\(\)/);
  assert.match(source, /triggers: \["onItemOpen", "onEventOpen"\]/);
});

test("the same carousel and grid draw either list; the switch is shown only with events and labels", () => {
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /showEvents \? eventItems\(events, projects, labels\) : productItems\(projects\)/);
  assert.match(view, /sourceLabels && events\.length > 0 \?/);
  assert.match(view, /role="group" aria-label=\{sourceLabels\.group\}/);
  assert.match(view, /aria-pressed=\{source === entry\}/);
  assert.match(view, /media: event\.media \?\? project\?\.metadata\.media/, "an event without a photo uses its project's picture");
  assert.match(view, /actions\.link\(item\.trigger, item\.payload\)/);
  assert.equal((view.match(/\{switcher\}/g) ?? []).length, 2, "the switch shows in the carousel and in the grid fallback");
  const css = read("src/index.css");
  assert.match(css, /\.project-curve-source button\[aria-pressed="true"\] \{ background:var\(--color-light\);color:var\(--color-ink\); \}/);
  assert.match(css, /\.project-curve-source button \{ min-height:var\(--space-44\);/);
  assert.match(css, /\.project-curve-outcome \{[^}]*border:var\(--space-hairline\) solid var\(--color-accent\)/);
});

test("card pictures load with CORS, so photos from the media host never taint the WebGL strip", () => {
  const posters = read("src/blocks/curvePosters.ts");
  assert.match(posters, /image\.crossOrigin = "anonymous";\n\s+image\.decoding = "async";/);
  assert.match(posters, /image\.onerror = \(\) => resolve\(null\);/, "a refused picture falls back to the drawn card");
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /<DecodeText className="project-scene-title-text"/, "titles keep the class the title morph and dashboard preview use");
});
