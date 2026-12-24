import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { curvePosition } from "../src/blocks/curveStrip.ts";
import { foldLayout, foldPosition, softwareRenderer } from "../src/blocks/foldDrum.ts";
import { connectSceneFrames, registerSceneFrame, requestSceneFrame, sceneFrameOf, sceneFramesConnected } from "../src/engine/sceneFrames.ts";

// The curved work strip, the compact Experience list and the decoding titles (owner choice, 2026-12-24):
// "Replace Work with the curved strip — for products/projects only …". Then the design task list (designTaskList.md):
// DS1 Experience as a folding vertical carousel, DS2 How I engineer on the same fold (Capabilities and Engineering
// stack merged), DS3 no Carousel / Grid switch ("I don't want to give the user to change anything") and the mockups'
// film grain. The owner: "implement all of those exactly as it is".

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const home = JSON.parse(read("config/pages/home.json"));
const nodes = [];
const walk = (node) => { nodes.push(node); (node.children ?? []).forEach(walk); };
(home.sections ?? [home.root ?? home]).forEach(walk);
const byId = (id) => nodes.find((node) => node.id === id);

test("scroll maps onto the strip with whole cards at whole steps and no dead stops", () => {
  for (const count of [1, 2, 3, 6]) {
    assert.equal(curvePosition(0, count), 0);
    assert.equal(curvePosition(1, count), Math.max(0, count - 1));
    for (let index = 0; index < count; index++) assert.ok(Math.abs(curvePosition(index / Math.max(1, count - 1), count) - index) < 1e-9, `card ${index} of ${count}`);
    let previous = -Infinity;
    for (let step = 0; step <= 200; step++) {
      const position = curvePosition(step / 200, count);
      assert.ok(position >= previous - 1e-12, "the strip never runs backwards");
      previous = position;
    }
  }
  assert.equal(curvePosition(-1, 3), 0, "progress is clamped");
  assert.equal(curvePosition(2, 3), 2);
});

test("a block's draw runs inside the shared engine: register, wake, unregister", () => {
  let woken = 0;
  connectSceneFrames(() => { woken++; });
  assert.equal(sceneFramesConnected(), true);
  const scene = {};
  const draw = () => false;
  const unregister = registerSceneFrame(scene, draw);
  assert.equal(sceneFrameOf(scene), draw);
  assert.equal(woken, 1, "registering wakes the engine");
  requestSceneFrame();
  assert.equal(woken, 2);
  unregister();
  assert.equal(sceneFrameOf(scene), undefined);
  connectSceneFrames(null);
  assert.equal(sceneFramesConnected(), false);
  requestSceneFrame();
  assert.equal(woken, 2, "no engine, nothing to wake");
});

test("the strip draws only from the engine's single loop", () => {
  const engine = read("src/useParallaxEngine.ts");
  assert.match(engine, /const draw = sceneFrameOf\(scene\.element\);/);
  assert.match(engine, /if \(draw\(sceneProgress, elapsed\)\) unsettled = true;/);
  assert.match(engine, /connectSceneFrames\(requestRender\);/);
  assert.match(engine, /connectSceneFrames\(null\);/);
  assert.doesNotMatch(read("src/blocks/curveStrip.ts"), /requestAnimationFrame\(/);
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.equal((view.match(/requestAnimationFrame\(/g) ?? []).length, 0, "no frame loop of its own");
  assert.match(view, /registerSceneFrame\(element, draw\)/);
});

test("home: Work is the curved strip, Experience the fold, then How I engineer; no view switch", () => {
  const work = byId("project-scenes");
  assert.equal(work.type, "project_scenes", "the same block type as the baseline");
  assert.equal(work.props.variant, "curve");
  assert.equal(work.props.viewLabels, undefined, "DS3: visitors get no Carousel / Grid switch");
  assert.ok(work.props.stepLabels.previous && work.props.stepLabels.next);
  const experience = byId("experience-timeline");
  assert.equal(experience.props.variant, "fold");
  assert.deepEqual(experience.props.tones, ["photo", "paper", "dark"], "monochrome grounds (owner, 2026-12-24)");
  assert.ok(experience.props.stepLabels.previous && experience.props.stepLabels.next);
  for (const id of ["work-header", "experience-header"]) assert.equal(byId(id).props.decode, true, id);
  const order = home.children.map((node) => node.id);
  assert.deepEqual(order.slice(order.indexOf("work"), order.indexOf("work") + 4), ["work", "experience", "engineering", "about"], "the mockup's order; Field log left home (owner review 2026-12-24)");
  assert.ok(!order.includes("stack") && !order.includes("services"), "DS2 replaces Capabilities and Engineering stack on home");
  const fold = byId("capability-fold");
  assert.equal(fold.type, "capability_fold");
  assert.equal(byId("engineering-header").props.decode, undefined, "no letter scramble in How I engineer");
  assert.deepEqual(fold.props.tones, ["dark", "tile", "sunken"]);
  assert.deepEqual(fold.actions.map((action) => action.trigger).sort(), ["onProjectOpen", "onRoleOpen", "onSiteOpen"]);
});

test("the decoding title keeps the real text in place for layout and assistive tech, and honours reduced motion", () => {
  const source = read("src/primitives/DecodeText.tsx");
  assert.match(source, /<span className="decode-text-real">\{text\}<\/span>/);
  assert.match(source, /<span className="decode-text-glyphs" aria-hidden="true">\{glyphs\}<\/span>/);
  const css = read("src/index.css");
  assert.match(css, /\.decode-text-glyphs \{ position:absolute;/, "the scramble is an overlay: it can never re-wrap a heading");
  assert.match(source, /prefers-reduced-motion: reduce/);
});

test("the carousel keeps a real, focusable link per product and keyboard steps", () => {
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /className="project-scene project-panel" data-index=\{index\}/);
  assert.match(view, /<h3 className="project-scene-title"><a href=\{actions\.href\(item\.trigger, item\.payload\)\}/, "products emit onItemOpen, events onEventOpen");
  assert.match(view, /if \(index !== current && event\.currentTarget\.matches\(":focus-visible"\)\) control\.current\?\.go\(index\);/, "keyboard focus brings a product to the centre (never a pointer press, and focus coming back to the centre card's caption leaves the page still)");
  assert.match(view, /useState\(canDrawStrip\)/, "no WebGL: the grid from the first render");
  assert.match(view, /event\.key === "ArrowRight"/);
  assert.doesNotMatch(view, /project-curve-views|viewLabels|"carousel" \| "grid"/, "DS3: no carousel/grid switch (the Products · Events switch changes content, not layout)");
  assert.match(view, /if \(!strip\) \{ onFail\(\); return; \}/, "no WebGL: the grid");
});

test("the fold settles softly on whole cards and never runs backwards", () => {
  for (const count of [1, 2, 3, 5]) {
    assert.equal(foldPosition(0, count), 0);
    assert.equal(foldPosition(1, count), Math.max(0, count - 1));
    for (let index = 0; index < count; index++) assert.ok(Math.abs(foldPosition(index / Math.max(1, count - 1), count) - index) < 1e-9, `card ${index} of ${count}`);
    let previous = -Infinity;
    for (let step = 0; step <= 200; step++) {
      const position = foldPosition(step / 200, count);
      assert.ok(position >= previous - 1e-12);
      previous = position;
    }
  }
  // The mockups' sizes: up to 1240 px beside the rail, 58% of the screen tall; phones full width less 16 px a side.
  assert.deepEqual(foldLayout(1440, 900, { tall: 0.58, tallPhone: 0.56, aspect: 0.52 }), { width: 1205, height: 522, gap: 52, offsetY: 9 });
  assert.deepEqual(foldLayout(390, 844, { tall: 0.58, tallPhone: 0.56, aspect: 0.52 }).width, 358);
});

test("both folds draw from the shared engine, keep every item reachable and fall back to a calm list", () => {
  const scene = read("src/blocks/foldScene.ts");
  assert.match(scene, /registerSceneFrame\(element, draw\)/);
  for (const path of ["src/blocks/foldDrum.ts", "src/blocks/foldScene.ts", "src/blocks/foldCards.ts", "src/blocks/CapabilityFoldView.tsx"]) assert.doesNotMatch(read(path), /requestAnimationFrame\(frame\)|setInterval/, path);
  assert.match(read("src/blocks/foldDrum.ts"), /failIfMajorPerformanceCaveat: true/);
  // CPU renderers pass that flag in Chrome but cannot hold the frame rate: they get the list too.
  for (const name of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)"]) assert.match(name, softwareRenderer, name);
  for (const name of ["ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)", "Apple M2", "ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)", "Adreno (TM) 740", "Mali-G78"]) assert.doesNotMatch(name, softwareRenderer, name);
  const experience = read("src/blocks/ExperienceTimelineView.tsx");
  assert.match(experience, /if \(!webgl \|\| !props\.entries\.length\) return <List \{\.\.\.props\} \/>;/, "no WebGL: the list");
  assert.match(experience, /<ol className="visually-hidden">/, "every role is a real button for keyboards and screen readers");
  assert.match(experience, /aria-live="polite"/);
  assert.doesNotMatch(experience, /DecodeText|experience-vstage/, "the rejected stage is gone");
  const capabilities = read("src/blocks/CapabilityFoldView.tsx");
  assert.doesNotMatch(capabilities, /DecodeText/, "no letter scramble in How I engineer");
  assert.match(capabilities, /role="dialog" aria-modal="true"/);
  assert.match(capabilities, /if \(event\.key === "Escape"\)/);
  assert.match(capabilities, /<Flat \{\.\.\.props\} caps=\{caps\} \/>/, "the calm list is always rendered");
  const css = read("src/index.css").replace(/\r\n/g, "\n");
  assert.match(css, /@media \(max-height: 559px\), \(prefers-reduced-motion: reduce\) \{\n  \.experience-fold \{ display:none; \}/, "Experience: the list where the pin does not run");
  assert.match(css, /@media \(max-height: 559px\), \(prefers-reduced-motion: reduce\) \{\n  \.capability-fold \{ display:none; \}/, "How I engineer: the list where the pin does not run");
  assert.doesNotMatch(css, /vstage|project-curve-views/);
});

test("text cards never split colours; still scenes skip the GPU work (owner, 2026-12-24)", () => {
  const drum = read("src/blocks/foldDrum.ts");
  const fragment = drum.slice(drum.indexOf("const FRAGMENT"), drum.indexOf("const SEG_X"));
  assert.equal((fragment.match(/texture2D\(/g) ?? []).length, 1, "the fold samples each card once: no colour split");
  assert.doesNotMatch(drum, /vOff/);
  assert.match(read("src/blocks/curveStrip.ts"), /vec4\(r\.r, c\.g, b\.b/, "the picture strip keeps its split");
  const scene = read("src/blocks/foldScene.ts");
  assert.match(scene, /if \(s\.velocity === 0 && s\.position === s\.drawnAt\) return false;/);
  const strip = read("src/blocks/ProjectCurveView.tsx");
  assert.match(strip, /if \(s\.velocity === 0 && s\.drawn === `\$\{s\.position\}:\$\{s\.hover\}`\) return false;/);
});

test("a resting fold card is drawn crisp; dark intros fill light; pinned stages do not double the section space", () => {
  const scene = read("src/blocks/foldScene.ts");
  assert.match(scene, /restCanvas\.style\.left = `\$\{Math\.round\(/, "the crisp copy sits at whole pixels");
  assert.match(scene, /toggleAttribute\("data-fold-still"/);
  for (const view of ["src/blocks/CapabilityFoldView.tsx", "src/blocks/ExperienceTimelineView.tsx"]) assert.match(read(view), /className="fold-rest-card" aria-hidden="true"/);
  const css = read("src/index.css").replace(/\r\n/g, "\n");
  assert.match(css, /\[data-fold-still\] \.fold-rest-card \{ visibility:visible; \}/);
  assert.match(css, /linear-gradient\(90deg, var\(--fill-on, var\(--color-ink\)\)/);
  assert.match(css, /\.projects:has\(\.project-curve-block\) \.section-note \{ --fill-on:var\(--color-light\)/);
  assert.match(css, /\.experience:has\(\.experience-fold\) \.section-note \{ --fill-on:var\(--color-light\)/);
  assert.match(css, /\.page-section:has\(> \.capability-fold-block\[data-mode="drum"\]\) \{ padding-bottom:0; \}/);
});

test("the film grain is the mockups' hard noise tile, on the dark scenes only", () => {
  const png = readFileSync(resolve(root, "public/images/grain.png"));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 160);
  const css = read("src/index.css");
  assert.match(css, /\.film-grain \{ position:absolute;inset:-50%;z-index:2;pointer-events:none;opacity:\.12;mix-blend-mode:overlay;background:url\("\/images\/grain\.png"\)/);
  assert.doesNotMatch(css, /feTurbulence/, "not the soft SVG noise that washed out");
  assert.match(read("src/blocks/ProjectCurveView.tsx"), /className="film-grain"/);
  assert.match(read("src/blocks/ExperienceTimelineView.tsx"), /className="film-grain"/);
  assert.doesNotMatch(read("src/blocks/CapabilityFoldView.tsx"), /film-grain/, "paper stays flat");
});

test("How I engineer's evidence resolves: every proof names a project, a role or the site; every tool is a technology", () => {
  for (const source of ["portfolio.json", "fixtures/portfolio.fixture.json"]) {
    const document = JSON.parse(read(source));
    const places = new Set([...document.projects.map((project) => project.slug), ...document.experience.map((entry) => entry.id), "site"]);
    const tools = new Set(document.technologies.flatMap((group) => group.items.map((item) => item.name)));
    const withEvidence = document.services.filter((service) => service.evidence);
    assert.equal(withEvidence.length, document.services.length, `${source}: every capability has its evidence`);
    for (const service of withEvidence) {
      assert.ok(service.evidence.how.length > 20, service.id);
      for (const proof of service.evidence.proofs) assert.ok(places.has(proof.ref), `${source} ${service.id}: ${proof.ref}`);
      for (const tool of service.evidence.tools) assert.ok(tools.has(tool), `${source} ${service.id}: ${tool}`);
    }
  }
});

test("without WebGL the grid still gives every product a real title link", () => {
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /className="project-scene project-panel project-curve-card bracketed"/);
  assert.match(view, /<h3 className="project-scene-title"><a href=\{actions\.href\(item\.trigger, item\.payload\)\} onClick=\{open\(item\)\}/, "the title link comes first in the DOM and feeds the title morph");
});

test("tearing the strip down keeps the canvas usable (React StrictMode re-runs the setup on the same canvas)", () => {
  // A dispose that lost the context left the second development-mode setup with a dead context: the carousel fell back
  // to the grid in development and in every browser test.
  const strip = read("src/blocks/curveStrip.ts");
  assert.match(strip, /if \(options\?\.loseContext\) gl\.getExtension\("WEBGL_lose_context"\)\?\.loseContext\(\);/);
  const view = read("src/blocks/ProjectCurveView.tsx");
  assert.match(view, /strip\?\.dispose\(\{ loseContext: true \}\);/, "only the throwaway probe canvas loses its context");
  assert.match(view, /\n      strip\.dispose\(\);/, "the live canvas keeps it");
});
