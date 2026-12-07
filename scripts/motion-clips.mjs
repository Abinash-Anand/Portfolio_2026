// Motion review clips (docs/motion/HILL_CLIMB.md). After `pnpm build`, records the same scripted journeys with the
// current theme (A) and with every variant in config/motion-variants.json, then renders one side-by-side film per
// variant and journey (A left, variant right) so the owner can compare them frame by frame.
//   node scripts/motion-clips.mjs [out-dir]        (default test-results/motion-clips)
// Headless Chromium on this machine, about 25 frames a second: good for comparing feel, not a physical device.
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const root = resolve(import.meta.dirname, "..");
const out = resolve(root, process.argv[2] ?? "test-results/motion-clips");
const PORT = Number(process.env.MOTION_CLIPS_PORT ?? 8460);
const BASE = `http://localhost:${PORT}`;
const SIZE = { width: 1280, height: 800 };
const FONT = process.env.MOTION_CLIPS_FONT ?? "/usr/share/fonts/opentype/inter/Inter-Medium.otf";
const file = JSON.parse(readFileSync(resolve(root, "config/motion-variants.json"), "utf8"));
const variants = [["a", "Current"], ...Object.entries(file.variants).map(([id, variant]) => [id, variant.label])];

const pause = (page, ms) => page.waitForTimeout(ms);
async function glide(page, selector, index = 0) {
  const box = await page.locator(selector).nth(index).boundingBox();
  if (box) await page.mouse.move(box.x + Math.min(box.width / 2, 320), box.y + box.height / 2, { steps: 14 });
}
async function wheel(page, steps, delta = 80, gap = 90) {
  for (let step = 0; step < steps; step++) { await page.mouse.wheel(0, delta); await pause(page, gap); }
}
async function scrollTo(page, selector, offset = 120) {
  await page.evaluate(([css, by]) => { const el = document.querySelector(css); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - by, behavior: "instant" }); }, [selector, offset]);
}
async function open(page, path, query) {
  await page.goto(`${BASE}${path}${query}`, { waitUntil: "networkidle" });
}

// Each journey is a list of segments. A segment first gets its page ready (not filmed), then `go()` marks where both
// sides of the film start, so page-load differences never put A and the variant out of step.
// Hovers and state changes (durations quick/base, the curve):
const journeys = {
  interactions: [
    async (page, go) => {
      await open(page, "/", ""); await scrollTo(page, ".service-list", 160); await page.mouse.move(640, 60); await pause(page, 1400);
      go();
      for (let row = 0; row < 4; row++) { await glide(page, ".service-row", row); await pause(page, 900); }
      for (let link = 0; link < 3; link++) { await glide(page, ".nav a", link + 1); await pause(page, 450); }
    },
    async (page, go) => {
      await open(page, "/about", ""); await scrollTo(page, ".stack-filters", 140); await page.mouse.move(640, 60); await pause(page, 1400);
      go();
      for (let tile = 0; tile < 6; tile++) { await glide(page, ".stack-tile button", tile); await pause(page, 600); }
      await page.locator(".stack-chip").nth(2).click(); await pause(page, 1000);
      await page.locator(".stack-chip").nth(0).click(); await pause(page, 1000);
    },
  ],
  // Arrivals (durations reveal/stagger, the curve): a page as it loads, then a steady wheel scroll through the sections.
  entrances: [
    async (page, go) => {
      await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" }); go();
      await pause(page, 1600); await wheel(page, 110); await pause(page, 800);
    },
    async (page, go) => {
      await page.goto(`${BASE}/about`, { waitUntil: "domcontentloaded" }); go();
      await pause(page, 1600); await wheel(page, 30); await pause(page, 800);
    },
  ],
};

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not up yet */ }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`preview server did not start on ${BASE}`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, "raw"), { recursive: true });
const server = spawn(process.execPath, [resolve(root, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort"], { cwd: root, stdio: "ignore" });
const manifest = { round: file.round, size: SIZE, clips: {}, films: [] };
try {
  await waitForServer();
  const browser = await chromium.launch();
  for (const [journey, run] of Object.entries(journeys)) {
    for (const [id] of variants) {
      const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: resolve(out, "raw"), size: SIZE }, reducedMotion: "no-preference" });
      // The review badge would sit under the film's label; hide it in recordings.
      await context.addInitScript(() => addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style"); style.textContent = ".motion-variant-badge{display:none!important}"; document.head.append(style);
      }));
      const page = await context.newPage();
      const created = Date.now();
      const at = () => (Date.now() - created) / 1000;
      // Set the variant for this tab (and warm the cache), then film each segment.
      await open(page, "/", id === "a" ? "?variant=off" : `?variant=${id}`);
      const segments = [];
      for (const segment of run) {
        let start = null;
        await segment(page, () => { start = at(); });
        segments.push({ start, end: at() });
      }
      const video = page.video();
      await context.close();
      const path = resolve(out, "raw", `${journey}-${id}.webm`);
      renameSync(await video.path(), path);
      manifest.clips[`${journey}-${id}`] = segments;
      console.log(`recorded ${journey} ${id} (${segments.map((part) => (part.end - part.start).toFixed(1)).join(" + ")} s)`);
    }
  }
  await browser.close();
} finally {
  server.kill();
}

// Side-by-side films: each segment cut on both sides from its own start, to the shorter length, then joined.
const label = (text) => text.replace(/[\\:'%]/g, (char) => `\\${char}`);
const text = (side) => `drawtext=fontfile=${FONT}:text='${label(side)}':x=24:y=h-th-24:fontsize=26:fontcolor=white:box=1:boxcolor=0x111111@0.85:boxborderw=12`;
for (const journey of Object.keys(journeys)) {
  const a = manifest.clips[`${journey}-a`];
  for (const [id, name] of variants.slice(1)) {
    const b = manifest.clips[`${journey}-${id}`];
    const inputs = [], filters = [], joined = [];
    let seconds = 0;
    a.forEach((partA, index) => {
      const partB = b[index];
      const length = Math.min(partA.end - partA.start, partB.end - partB.start);
      seconds += length;
      inputs.push("-ss", partA.start.toFixed(2), "-t", length.toFixed(2), "-i", resolve(out, "raw", `${journey}-a.webm`));
      inputs.push("-ss", partB.start.toFixed(2), "-t", length.toFixed(2), "-i", resolve(out, "raw", `${journey}-${id}.webm`));
      const left = index * 2, right = left + 1;
      filters.push(`[${left}:v]fps=25,scale=960:-2,setsar=1,${text("A · Current")}[l${index}]`);
      filters.push(`[${right}:v]fps=25,scale=960:-2,setsar=1,${text(`${id.toUpperCase()} · ${name}`)}[r${index}]`);
      filters.push(`[l${index}][r${index}]hstack=inputs=2[s${index}]`);
      joined.push(`[s${index}]`);
    });
    filters.push(`${joined.join("")}concat=n=${a.length}:v=1:a=0[film]`);
    const film = `${journey}-a-vs-${id}.mp4`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", filters.join(";"), "-map", "[film]",
      "-c:v", "libx264", "-crf", "27", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", resolve(out, film)]);
    manifest.films.push({ journey, variant: id, label: name, file: film, seconds: +seconds.toFixed(1) });
    console.log(`film ${film}`);
  }
}
writeFileSync(resolve(out, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`done: ${out}`);
