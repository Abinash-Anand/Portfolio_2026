// Before/after screenshot sheets for the owner (redesignTaskList.md F.0, F.12). Run after `pnpm build`:
//   pnpm ux:sheets before        # on the old build
//   pnpm ux:sheets after         # on the new build
//   UX_SHEETS_REDUCED=1 pnpm ux:sheets reduced   # with reduced motion
// Every page (and every case-study / event page) at 1440×900 and 390×844 is captured screen by screen, as a visitor
// scrolling through it sees it (motion on). test-results/sheets/index.html puts all captured labels side by side.
// Headless Chromium, not a physical device.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { detailRoutes } from "./layout-guard.mjs";

const root = resolve(import.meta.dirname, "..");
const label = (process.argv[2] ?? "after").replace(/[^a-z0-9-]/gi, "");
const PORT = Number(process.env.UX_CHECK_PORT ?? 8451);
const BASE = `http://localhost:${PORT}`;
const PAGES = (process.env.UX_CHECK_ROUTES ?? "/,/projects,/about,/experience,/contact,/events").split(",");
const ROUTES = [...PAGES, ...(process.env.UX_CHECK_ROUTES ? [] : detailRoutes(root))];
const VIEWPORTS = [["desktop", 1440, 900], ["phone", 390, 844]];
const MAX_SCREENS = 16;
const out = resolve(root, "test-results/sheets");
const slug = (route) => (route === "/" ? "home" : route.slice(1).replace(/\//g, "-"));

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not up yet */ }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`preview server did not start on ${BASE}`);
}

async function capture(browser, route, [name, width, height]) {
  // UX_SHEETS_REDUCED=1 captures with prefers-reduced-motion: reduce (makeoverTaskList.md M4.1).
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: process.env.UX_SHEETS_REDUCED ? "reduce" : "no-preference" });
  const page = await context.newPage();
  await page.goto(BASE + route, { waitUntil: "load" });
  await page.waitForTimeout(900);
  const total = await page.evaluate(() => {
    const scroller = document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement;
    return Math.ceil(scroller.scrollHeight / innerHeight);
  });
  for (let index = 0; index < Math.min(total, MAX_SCREENS); index++) {
    await page.evaluate((i) => {
      const scroller = document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement;
      scroller.scrollTo({ top: i * innerHeight, behavior: "instant" });
    }, index);
    await page.waitForTimeout(600);
    await page.screenshot({ path: resolve(out, label, `${slug(route)}-${name}-${String(index).padStart(2, "0")}.jpg`), type: "jpeg", quality: 60 });
  }
  await context.close();
  return total;
}

function writeIndex() {
  const labels = readdirSync(out, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    .sort((a, b) => (a === "before" ? -1 : b === "before" ? 1 : a.localeCompare(b)));
  const files = Object.fromEntries(labels.map((name) => [name, readdirSync(resolve(out, name)).sort()]));
  const groups = [...new Set(Object.values(files).flat().map((file) => file.replace(/-\d\d\.jpg$/, "")))].sort();
  const column = (name, group) => `<div class="col"><h3>${name}</h3>${files[name].filter((file) => file.startsWith(`${group}-`) && /^\d\d\.jpg$/.test(file.slice(group.length + 1))).map((file) => `<img loading="lazy" src="${name}/${file}" alt="${group} ${name} ${file.slice(-6, -4)}">`).join("") || "<p>—</p>"}</div>`;
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Screenshot sheets</title>
<style>body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#fff;color:#111}section{margin:0 0 48px}.row{display:flex;gap:16px;align-items:flex-start}.col{flex:1;min-width:0}.col img{display:block;width:100%;border:1px solid #ccc;margin:0 0 4px}.phone .col{flex:0 1 320px}h2{font-size:18px;border-top:2px solid #111;padding-top:8px}h3{font-size:13px;text-transform:uppercase;letter-spacing:.08em}</style>
<h1>Screenshot sheets (${labels.join(" · ")})</h1><p>Each page as a visitor scrolls through it, one viewport per image. Headless Chromium, not a physical device.</p>
${groups.map((group) => `<section class="${group.endsWith("phone") ? "phone" : "desktop"}"><h2>${group}</h2><div class="row">${labels.map((name) => column(name, group)).join("")}</div></section>`).join("\n")}`;
  writeFileSync(resolve(out, "index.html"), html);
}

if (!existsSync(resolve(root, "dist/index.html"))) throw new Error("run pnpm build first");
rmSync(resolve(out, label), { recursive: true, force: true });
mkdirSync(resolve(out, label), { recursive: true });
const server = spawn(process.execPath, [resolve(root, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
try {
  await waitForServer();
  const browser = await chromium.launch();
  for (const route of ROUTES) for (const viewport of VIEWPORTS) console.log(`${route} ${viewport[0]}: ${await capture(browser, route, viewport)} screens`);
  await browser.close();
} finally {
  server.kill();
}
writeIndex();
console.log(`Sheets: test-results/sheets/index.html (${label})`);
