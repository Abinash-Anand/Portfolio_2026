import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

// Products and events in one carousel (owner, 2026-12-24, mockup "Products and events carousel"): the curved work
// strip stays as it is and events open their own page. Owner review 2026-12-24: the strip holds the products and then
// the events, one scroll, and the Products · Events switch follows the centre card and jumps between the two parts.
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

test("one strip holds products then events; the switch follows the centre card and is shown only with events and labels", () => {
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /const all = useMemo\(\(\) => \[\.\.\.products, \.\.\.happenings\]/, "products first, then events, in one list");
  assert.match(view, /<Carousel \{\.\.\.props\} items=\{all\} split=\{products\.length\}/);
  assert.match(view, /const active: Source = current >= split \? "events" : "products";/, "the switch shows which part the centre card is in");
  assert.match(view, /control\.current\?\.go\(next === "events" \? split : 0\)/, "pressing a side jumps to that part's first card");
  assert.match(view, /const withEvents = !!sourceLabels && events\.length > 0;/);
  assert.match(view, /role="group" aria-label=\{sourceLabels!\.group\}/);
  assert.match(view, /aria-pressed=\{active === entry\}/);
  assert.match(view, /source === "events" && withEvents \? happenings : products/, "the grid fallback still shows one part at a time");
  assert.match(view, /media: event\.media \?\? project\?\.metadata\.media/, "an event without a photo uses its project's picture");
  assert.match(view, /actions\.link\(item\.trigger, item\.payload\)/);
  assert.match(view, /\{switcher\(active, \(next\) => control/, "the switch shows in the carousel");
  assert.match(view, /\{switcher\(active, \(\) => \{\}\)\}/, "and in the grid fallback");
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
