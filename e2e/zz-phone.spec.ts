import { test, expect } from "@playwright/test";
// Phone pass (M4.2): 320 and 390 px with touch, and a short landscape screen where pins must be off.
for (const width of [320, 390]) test(`phone ${width}`, async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await page.setViewportSize({ width, height: 740 });
  for (const path of ["/", "/projects", "/about", "/experience", "/contact", "/events", "/projects/code-sentinel"]) {
    await page.goto(path); await page.waitForLoadState("networkidle");
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sideways, `${path} at ${width}`).toBeLessThanOrEqual(0);
    const H = await page.evaluate(() => (document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement)!.scrollHeight);
    for (let i = 0, y = 0; y < H && i < 24; i++, y += 740 * 1.5) {
      await page.evaluate((top) => (document.querySelector(".overlay.open .overlay-scroll") ?? document.scrollingElement)!.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(250);
      if (path === "/" && i % 2 === 0) await page.screenshot({ path: `/tmp/claude-0/s/690747089256/scratchpad/p-${width}-${String(i).padStart(2, "0")}.png` });
    }
  }
});
test("short landscape screen: no pinned stage is sticky", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile");
  await page.setViewportSize({ width: 740, height: 390 });
  await page.goto("/"); await page.waitForLoadState("networkidle");
  const stuck = await page.evaluate(() => [...document.querySelectorAll(".pinned-stage")].filter((stage) => getComputedStyle(stage).position === "sticky").length);
  expect(stuck).toBe(0);
});
