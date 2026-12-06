import { expect, test, type Page } from "@playwright/test";

// The pinned, scrubbed scene (src/primitives/PinnedScene.tsx, makeoverTaskList.md M1.5). The engine watches the DOM,
// so the test appends a scene shaped exactly like the primitive's markup to the home page and drives it with native
// scrolling. Simulated input in headless Chromium, not a physical device.

async function addScene(page: Page, attributes = "") {
  await page.goto("/");
  // Block views load on demand (src/registry/lazy.tsx); measure once the page has its full height.
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".contact, #contact").first()).toBeAttached();
  await page.evaluate((extra) => {
    const host = document.createElement("div");
    host.innerHTML = `<div class="pinned-track" id="pin-test" data-scroll-scene data-scene-origin="pinned" style="--pin-length:300svh;--pin-length-phone:200svh" ${extra}>`
      + `<div class="pinned-stage"><span class="scroll-layer" id="pin-layer" data-scroll-layer data-y="0:0, 1:100" data-damping="0.16">layer</span></div></div>`;
    document.querySelector("main, #root")!.append(host.firstElementChild!);
  }, attributes);
  await page.waitForTimeout(200);
}
const geometry = (page: Page) => page.evaluate(() => {
  const track = document.getElementById("pin-test")!;
  return { top: track.getBoundingClientRect().top + scrollY, height: track.offsetHeight, viewport: innerHeight };
});
const progress = (page: Page) => page.evaluate(() => Number(document.getElementById("pin-test")!.style.getPropertyValue("--scene-progress")));
const layerY = (page: Page) => page.evaluate(() => parseFloat(document.getElementById("pin-layer")!.style.getPropertyValue("--scene-y")));
const frames = (page: Page, count: number) => page.evaluate((n) => new Promise<void>((done) => { let left = n; const tick = () => (--left <= 0 ? done() : requestAnimationFrame(tick)); requestAnimationFrame(tick); }), count);

test("progress is 0, .5 and 1 at the start, middle and end of the pinned range, and layers follow scroll 1:1", async ({ page }) => {
  await addScene(page);
  const { top, height, viewport } = await geometry(page);
  for (const [at, expected] of [[0, 0], [0.5, 0.5], [1, 1]] as const) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(top + (height - viewport) * at));
    await frames(page, 3);
    expect(await progress(page)).toBeCloseTo(expected, 2);
    expect(await layerY(page)).toBeCloseTo(expected * 100, 0);
  }
  // Scrubbed: one scroll step settles in about one frame, not over the damping's dozens of frames.
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(top + (height - viewport) * 0.25));
  await frames(page, 2);
  expect(await layerY(page)).toBeCloseTo(15.625, 0);
  const stage = await page.evaluate(() => document.querySelector("#pin-test .pinned-stage")!.getBoundingClientRect().top);
  expect(Math.abs(stage)).toBeLessThan(1);
});

test("keyboard scrolling stays native through a pinned scene", async ({ page }) => {
  await addScene(page);
  const { top } = await geometry(page);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(top));
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.press("PageDown");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
  await expect.poll(() => progress(page)).toBeGreaterThan(0);
});

test("without motion the pin is removed and the scene is as tall as its content", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await addScene(page);
  const { height, viewport } = await geometry(page);
  expect(height).toBeLessThan(viewport);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("#pin-test .pinned-stage")!).position)).toBe("relative");
});

test("on phones a scene can opt out of the pin", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await addScene(page, 'data-pin-phone="off"');
  const { height, viewport } = await geometry(page);
  expect(height).toBeLessThan(viewport);
});
