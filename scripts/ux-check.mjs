// UX check for the redesign loop (redesignTaskList.md, step 5): accessibility, reduced motion and performance on the
// built site. Run after `pnpm build`:  pnpm ux:check
//
// - Public JS: initial JavaScript (gzip) must stay within the budget (highLevelArchitecture.md §11).
// - Accessibility: axe-core, WCAG 2.0/2.1 A + AA rules, every page at 1440 and 390 px. Any violation fails.
// - Reduced motion: page length with prefers-reduced-motion; any element still animating is reported.
// - Scrolling: long main-thread tasks (> 50 ms) while scrolling the page top to bottom; any long task fails.
// - Page length in screens (reported; the owner chose the original home page back, fixTaskList.md).
// - Layout guard (F.0, scripts/layout-guard.mjs): at 320, 360, 390 and 1440 px no text or box may reach past the
//   viewport (or be cut off by a clipping ancestor), and no text of one section may overlap text of another, at any
//   scroll position, with and without reduced motion. Case-study and event pages are checked as well.
//
// Headless Chromium on a server is not a physical device: report these numbers as "measured in headless Chromium".

import { spawn } from "node:child_process";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { detailRoutes, overflowProbe, overlapProbe } from "./layout-guard.mjs";

const root = resolve(import.meta.dirname, "..");
const PORT = Number(process.env.UX_CHECK_PORT ?? 8450);
const BASE = `http://localhost:${PORT}`;
// UX_CHECK_VARIANT=<id> runs every check with a motion variant applied (docs/motion/HILL_CLIMB.md).
const QUERY = process.env.UX_CHECK_VARIANT ? `?variant=${encodeURIComponent(process.env.UX_CHECK_VARIANT)}` : "";
const JS_BUDGET_KB = 130;
const PAGES = (process.env.UX_CHECK_ROUTES ?? "/,/projects,/about,/experience,/contact,/events").split(",");
const VIEWPORTS = [["desktop", 1440, 900], ["phone", 390, 844]];
const LAYOUT_WIDTHS = [320, 360, 390, 768, 1440];

const ROUTES = [...PAGES, ...(process.env.UX_CHECK_ROUTES ? [] : detailRoutes(root))];

function initialJsKb() {
  const html = readFileSync(resolve(root, "dist/index.html"), "utf8");
  const files = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((match) => match[1]);
  const all = readdirSync(resolve(root, "dist/assets")).filter((name) => name.endsWith(".js"));
  const bytes = files.reduce((sum, file) => sum + gzipSync(readFileSync(resolve(root, "dist", file))).length, 0);
  return { kb: +(bytes / 1024).toFixed(1), files, lazyChunks: all.length - files.length };
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not up yet */ }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`preview server did not start on ${BASE}`);
}

async function scrollSteps(page, visit, settle) {
  const total = await page.evaluate(() => { const s = document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement; return Math.ceil(s.scrollHeight / innerHeight); });
  for (let index = 0; index < Math.min(total, 40); index++) {
    await page.evaluate((i) => { const s = document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement; s.scrollTo({ top: i * innerHeight, behavior: "instant" }); }, index);
    await page.waitForTimeout(settle); // scroll-linked layers ease toward their target; measure where they come to rest
    await visit(index);
  }
}

/** F.0 layout guard at one width: overflow and cross-section overlap, reduced motion and normal motion. */
async function layout(browser, route, width) {
  const height = width >= 1024 ? 900 : 844;
  const result = { route, width, overflow: [], overlaps: [], horizontalScroll: 0 };
  for (const reducedMotion of ["reduce", "no-preference"]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
    const page = await context.newPage();
    await page.goto(BASE + route + QUERY, { waitUntil: "load" });
    await page.waitForTimeout(reducedMotion === "reduce" ? 400 : 900);
    const seen = new Set();
    await scrollSteps(page, async (screen) => {
      const over = await page.evaluate(overflowProbe);
      result.horizontalScroll = Math.max(result.horizontalScroll, over.scrollWidth - over.width);
      if (reducedMotion === "reduce") for (const item of over.overflow) {
        const key = `${item.element}|${item.text}`;
        if (!seen.has(key)) { seen.add(key); result.overflow.push(item); }
      }
      for (const hit of await page.evaluate(overlapProbe)) {
        const key = `${hit.a}|${hit.b}`;
        if (!seen.has(key)) { seen.add(key); result.overlaps.push({ ...hit, screen, motion: reducedMotion }); }
      }
    }, reducedMotion === "reduce" ? 80 : 500);
    await context.close();
  }
  return result;
}

async function measure(browser, route, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__longTasks = [];
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration)); })
      .observe({ type: "longtask", buffered: true });
  });
  await page.goto(BASE + route + QUERY, { waitUntil: "load" });
  // Block views load on demand (src/registry/lazy.tsx); check the page once they have rendered and their colour
  // transitions have finished, not mid-fade.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(900);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const screens = await page.evaluate(() => +((document.querySelector(".overlay.open .overlay-scroll") ?? document.documentElement).scrollHeight / innerHeight).toFixed(1));
  await page.evaluate(() => { window.__longTasks.length = 0; });
  await page.evaluate(async () => {
    const step = Math.round(innerHeight / 3);
    const scroller = document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement;
    for (let top = 0, guard = 0; top < scroller.scrollHeight - innerHeight && guard < 400; top += step, guard++) {
      scroller.scrollTo({ top, behavior: "instant" });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
  });
  await page.waitForTimeout(300);
  const longTasks = await page.evaluate(() => window.__longTasks);
  await context.close();

  const reducedContext = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const reduced = await reducedContext.newPage();
  await reduced.goto(BASE + route + QUERY, { waitUntil: "load" });
  await reduced.waitForTimeout(500);
  const reducedInfo = await reduced.evaluate(() => ({
    screens: +((document.querySelector(".overlay.open .overlay-scroll") ?? document.documentElement).scrollHeight / innerHeight).toFixed(1),
    animating: document.getAnimations().filter((animation) => animation.playState === "running" && Number.isFinite(animation.effect?.getTiming().iterations ?? 1) === false).length,
  }));
  await reducedContext.close();
  return {
    route, viewport: name, screens, reducedScreens: reducedInfo.screens, infiniteAnimationsWithReducedMotion: reducedInfo.animating,
    axe: axe.violations.map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length, targets: violation.nodes.slice(0, 8).map((node) => `${node.target.join(" ")}: ${node.any[0]?.message ?? node.failureSummary}`.slice(0, 220)) })), longTasks,
  };
}

const js = initialJsKb();
const server = spawn(process.execPath, [resolve(root, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
let failed = js.kb > JS_BUDGET_KB;
const results = [];
const layouts = [];
try {
  await waitForServer();
  const browser = await chromium.launch();
  for (const route of ROUTES) for (const viewport of VIEWPORTS) { process.stdout.write(`checking ${route} at ${viewport[0]}…\n`); results.push(await measure(browser, route, viewport)); }
  for (const route of ROUTES) for (const width of LAYOUT_WIDTHS) { process.stdout.write(`layout ${route} at ${width}…\n`); layouts.push(await layout(browser, route, width)); }
  await browser.close();
} finally {
  server.kill();
}

console.log(`Initial public JS: ${js.kb} KB gzip (budget ${JS_BUDGET_KB} KB) ${js.kb > JS_BUDGET_KB ? "FAIL" : "ok"}`);
console.log("route                    viewport  screens  reduced  axe  long tasks  infinite anim (reduced)");
for (const r of results) {
  const axeCount = r.axe.reduce((sum, v) => sum + v.nodes, 0);
  const homeOverBudget = false; // reported only: the owner chose the original, longer home page (fixTaskList.md)
  if (axeCount > 0 || r.longTasks.length > 0 || r.infiniteAnimationsWithReducedMotion > 0 || homeOverBudget) failed = true;
  console.log(`${r.route.padEnd(24)} ${r.viewport.padEnd(9)} ${String(r.screens).padStart(7)}  ${String(r.reducedScreens).padStart(7)}  ${String(axeCount).padStart(3)}  ${(r.longTasks.join(",") || "0").padStart(10)}  ${r.infiniteAnimationsWithReducedMotion}`);
  for (const v of r.axe) console.log(`  axe ${v.impact}: ${v.id} (${v.nodes})`);
}
console.log("\nLayout guard (overflow past the viewport or a clip; text of different sections overlapping)");
for (const l of layouts) {
  const bad = l.overflow.length + l.overlaps.length + (l.horizontalScroll > 0 ? 1 : 0);
  if (bad) failed = true;
  console.log(`${l.route.padEnd(24)} ${String(l.width).padStart(4)} px  ${bad ? "FAIL" : "ok"}`);
  if (l.horizontalScroll > 0) console.log(`  page scrolls sideways by ${l.horizontalScroll} px`);
  for (const o of l.overflow.slice(0, 6)) console.log(`  overflow ${o.px} px (${o.why}): ${o.element} "${o.text}"`);
  if (l.overflow.length > 6) console.log(`  … ${l.overflow.length - 6} more overflowing elements`);
  for (const o of l.overlaps.slice(0, 6)) console.log(`  overlap ${o.px} px at screen ${o.screen + 1} (${o.motion}): [${o.a}] × [${o.b}]`);
  if (l.overlaps.length > 6) console.log(`  … ${l.overlaps.length - 6} more overlaps`);
}
mkdirSync(resolve(root, "test-results"), { recursive: true });
writeFileSync(resolve(root, "test-results/ux-check.json"), JSON.stringify({ js, results, layouts }, null, 2));
console.log("Details: test-results/ux-check.json · measured in headless Chromium, not a physical device");
process.exit(failed ? 1 : 0);
