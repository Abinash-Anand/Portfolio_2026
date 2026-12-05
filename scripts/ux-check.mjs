// UX check for the redesign loop (redesignTaskList.md, step 5): accessibility, reduced motion and performance on the
// built site. Run after `pnpm build`:  pnpm ux:check
//
// - Public JS: initial JavaScript (gzip) must stay within the budget (highLevelArchitecture.md §11).
// - Accessibility: axe-core, WCAG 2.0/2.1 A + AA rules, every page at 1440 and 390 px. Any violation fails.
// - Reduced motion: page length with prefers-reduced-motion; any element still animating is reported.
// - Scrolling: long main-thread tasks (> 50 ms) while scrolling the page top to bottom; any long task fails.
// - Page length in screens (reported; the home-page target is in redesignTaskList.md B.8).
//
// Headless Chromium on a server is not a physical device: report these numbers as "measured in headless Chromium".

import { spawn } from "node:child_process";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

const root = resolve(import.meta.dirname, "..");
const PORT = Number(process.env.UX_CHECK_PORT ?? 8450);
const BASE = `http://localhost:${PORT}`;
const JS_BUDGET_KB = 130;
const HOME_DESKTOP_SCREEN_BUDGET = 12;
const ROUTES = (process.env.UX_CHECK_ROUTES ?? "/,/projects,/about,/experience,/contact,/events").split(",");
const VIEWPORTS = [["desktop", 1440, 900], ["phone", 390, 844]];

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

async function measure(browser, route, [name, width, height]) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__longTasks = [];
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.__longTasks.push(Math.round(entry.duration)); })
      .observe({ type: "longtask", buffered: true });
  });
  await page.goto(BASE + route, { waitUntil: "load" });
  await page.waitForTimeout(500);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const screens = await page.evaluate(() => +(document.documentElement.scrollHeight / innerHeight).toFixed(1));
  await page.evaluate(() => { window.__longTasks.length = 0; });
  await page.evaluate(async () => {
    const step = Math.round(innerHeight / 3);
    for (let top = 0, guard = 0; top < document.documentElement.scrollHeight - innerHeight && guard < 400; top += step, guard++) {
      window.scrollTo({ top, behavior: "instant" });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
  });
  await page.waitForTimeout(300);
  const longTasks = await page.evaluate(() => window.__longTasks);
  await context.close();

  const reducedContext = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const reduced = await reducedContext.newPage();
  await reduced.goto(BASE + route, { waitUntil: "load" });
  await reduced.waitForTimeout(500);
  const reducedInfo = await reduced.evaluate(() => ({
    screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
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
try {
  await waitForServer();
  const browser = await chromium.launch();
  for (const route of ROUTES) for (const viewport of VIEWPORTS) { process.stdout.write(`checking ${route} at ${viewport[0]}…\n`); results.push(await measure(browser, route, viewport)); }
  await browser.close();
} finally {
  server.kill();
}

console.log(`Initial public JS: ${js.kb} KB gzip (budget ${JS_BUDGET_KB} KB) ${js.kb > JS_BUDGET_KB ? "FAIL" : "ok"}`);
console.log("route        viewport  screens  reduced  axe  long tasks  infinite anim (reduced)");
for (const r of results) {
  const axeCount = r.axe.reduce((sum, v) => sum + v.nodes, 0);
  const homeOverBudget = r.route === "/" && r.viewport === "desktop" && r.screens > HOME_DESKTOP_SCREEN_BUDGET;
  if (axeCount > 0 || r.longTasks.length > 0 || r.infiniteAnimationsWithReducedMotion > 0 || homeOverBudget) failed = true;
  console.log(`${r.route.padEnd(12)} ${r.viewport.padEnd(9)} ${String(r.screens).padStart(7)}  ${String(r.reducedScreens).padStart(7)}  ${String(axeCount).padStart(3)}  ${(r.longTasks.join(",") || "0").padStart(10)}  ${r.infiniteAnimationsWithReducedMotion}`);
  if (homeOverBudget) console.log(`  FAIL: home page is over the ${HOME_DESKTOP_SCREEN_BUDGET}-screen desktop budget`);
  for (const v of r.axe) console.log(`  axe ${v.impact}: ${v.id} (${v.nodes})`);
}
mkdirSync(resolve(root, "test-results"), { recursive: true });
writeFileSync(resolve(root, "test-results/ux-check.json"), JSON.stringify({ js, results }, null, 2));
console.log("Details: test-results/ux-check.json · measured in headless Chromium, not a physical device");
process.exit(failed ? 1 : 0);
