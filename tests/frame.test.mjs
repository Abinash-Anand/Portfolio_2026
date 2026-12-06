import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadApp } from "./helpers/app.mjs";

// Browser frame (makeoverTaskList.md M1.9): bar with three dots over the media; with depth, the frame is the scroll
// layer (1.15× travel, scale 1.06 → 1) and the media inside keeps no motion of its own.

const { load } = loadApp(undefined);
const { Frame } = load("src/primitives/Frame.tsx");
const { MotionContext } = load("src/engine/context.ts");
const render = (element, motion = "scene") => renderToStaticMarkup(React.createElement(MotionContext.Provider, { value: motion }, element));

test("a frame draws its bar and holds the media", () => {
  const html = render(React.createElement(Frame, { label: "synthgraph.app" }, React.createElement("img", { src: "/a.jpg", alt: "A" })));
  assert.match(html, /<figure class="frame"><span class="frame-bar" aria-hidden="true"><i><\/i><i><\/i><i><\/i><span class="frame-label">synthgraph.app<\/span><\/span><span class="frame-media"><img src="\/a.jpg" alt="A"\/><\/span><\/figure>$/);
});

test("with depth the frame is the layer: 1.15× travel and scale 1.06 → 1, kept on phones", () => {
  const html = render(React.createElement(Frame, { depth: true, travel: 40 }, React.createElement("img", { src: "/a.jpg", alt: "A" })));
  assert.match(html, /class="frame scroll-layer" data-scroll-layer="true" data-y="46,0,-46" data-scale="1.06,1,1" data-damping="0.16" data-phone="0.6"/);
  assert.doesNotMatch(html, /<img[^>]*data-scroll-layer/);
  assert.doesNotMatch(render(React.createElement(Frame, { depth: true }, "x"), "none"), /data-scroll-layer/, "motion none keeps the frame still");
});
