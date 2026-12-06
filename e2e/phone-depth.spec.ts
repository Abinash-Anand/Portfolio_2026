import { expect, test } from "@playwright/test";

// Depth on phones (makeoverTaskList.md M1.6): layers that opt in with `data-phone` keep that share of their travel
// below 600 px; every other layer keeps the attenuation. Headless Chromium at 390 px, not a physical device.

test("on a phone the hero portrait keeps its depth while the hero text stays attenuated", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await page.goto("/");
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.6, behavior: "instant" }));
  const travel = (selector: string) => page.evaluate((s) => Math.abs(parseFloat((document.querySelector(s) as HTMLElement).style.getPropertyValue("--scene-y")) || 0), selector);
  const raw = (selector: string) => page.evaluate((s) => (document.querySelector(s) as HTMLElement).dataset.y!.split(",").map(Number), selector);
  await expect.poll(() => travel(".hero-portrait-image"), { timeout: 4000 }).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await page.locator(".hero-portrait-image").getAttribute("data-phone")).toBe("0.6");
  expect(await page.locator(".hero-summary").getAttribute("data-phone")).toBeNull();
  // Share of the designed travel each layer reaches at the same scene progress.
  const progress = await page.evaluate(() => Number((document.querySelector(".hero-portrait-image")!.closest("[data-scroll-scene]") as HTMLElement).style.getPropertyValue("--scene-progress")));
  const designed = (frames: number[]) => { const t = (progress - 0.5) * 2; const s = t * t * (3 - 2 * t); return Math.abs(frames[1] + (frames[2] - frames[1]) * s); };
  const portrait = (await travel(".hero-portrait-image")) / designed(await raw(".hero-portrait-image"));
  const summary = (await travel(".hero-summary")) / designed(await raw(".hero-summary"));
  expect(progress).toBeGreaterThan(0.5);
  expect(portrait).toBeGreaterThan(0.5);
  expect(summary).toBeLessThan(0.35);
});
