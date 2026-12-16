import { expect, test, type Page } from "@playwright/test";

// Depth on phones (makeoverTaskList.md M1.6, polishTaskList.md T3): layers that opt in with `data-phone` keep that share
// of their travel below 600 px; every other layer keeps the phone share (72 %), so the portrait still travels further
// than its plates. Headless Chromium at 390 px, not a physical device.

const smoothstep = (value: number) => value * value * (3 - 2 * value);
// The designed value at a progress, for "a,b,c" or "progress:value" keyframes (src/engine/keyframes.ts).
function designed(raw: string, progress: number) {
  const parts = raw.split(",").map((part) => part.trim());
  const stops = parts.some((part) => part.includes(":")) ? parts.map((part) => part.split(":").map(Number) as [number, number]) : parts.map((part, index) => [index / 2, Number(part)] as [number, number]);
  if (progress <= stops[0]![0]) return stops[0]![1];
  for (let index = 1; index < stops.length; index++) {
    const [at, value] = stops[index]!;
    const [fromAt, fromValue] = stops[index - 1]!;
    if (progress <= at) return fromValue + (value - fromValue) * smoothstep((progress - fromAt) / (at - fromAt));
  }
  return stops[stops.length - 1]![1];
}
const share = (page: Page, selector: string) => page.evaluate((s) => {
  const element = document.querySelector(s) as HTMLElement;
  const scene = element.closest("[data-scroll-scene]") as HTMLElement;
  return { travel: parseFloat(element.style.getPropertyValue("--scene-y")) || 0, frames: element.dataset.y!, progress: Number(scene.style.getPropertyValue("--scene-progress")) };
}, selector);

test("on a phone the hero portrait keeps its depth while its plates stay attenuated", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await page.goto("/");
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.15, behavior: "instant" }));
  await expect.poll(async () => Math.abs((await share(page, ".hero-portrait-image")).travel), { timeout: 4000 }).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await page.locator(".hero-portrait-image").getAttribute("data-phone")).toBe("1");
  expect(await page.locator(".hero-portrait-plate-top").getAttribute("data-phone")).toBeNull();
  const portrait = await share(page, ".hero-portrait-image");
  const plate = await share(page, ".hero-portrait-plate-top");
  // The engine scales the distance from a layer's rest (its value mid-scene), so compare that distance.
  const kept = ({ travel, frames, progress }: { travel: number; frames: string; progress: number }) => {
    const rest = designed(frames, 0.5);
    const full = designed(frames, progress) - rest;
    expect(Math.abs(full)).toBeGreaterThan(3);
    return Math.abs((travel - rest) / full);
  };
  const portraitShare = kept(portrait);
  const plateShare = kept(plate);
  expect(portraitShare).toBeGreaterThan(0.9);
  expect(plateShare).toBeGreaterThan(0.5);
  expect(plateShare).toBeLessThan(portraitShare - 0.15);
});
