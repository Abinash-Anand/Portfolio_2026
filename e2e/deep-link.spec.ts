import { expect, test } from "@playwright/test";

// A first visit to a section link (/#experience) lands on that section, even though block views load on demand
// (src/registry/lazy.tsx, makeoverTaskList.md M1.10). Headless Chromium, not a physical device.

for (const section of ["experience", "engineering", "about", "contact"]) {
  test(`/#${section} lands on its section`, async ({ page }) => {
    await page.goto(`/#${section}`);
    // The landing settles once the on-demand views have rendered; wait for the final position, within 2 px.
    await expect.poll(() => page.evaluate((id) => Math.abs(Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? 99999)), section), { timeout: 5000 }).toBeLessThanOrEqual(2);
  });
}

test("a visitor who scrolls first is not pulled back", async ({ page }) => {
  await page.goto("/#contact");
  await page.waitForTimeout(100);
  await page.mouse.wheel(0, 300);
  // The wheel glides (inertia, STABILITY_CONTRACT.md §4); on a slow CI machine it can still be moving after 600 ms. Take
  // the visitor's position once it has held still for 300 ms (at most 4 s), then check nothing pulls it back.
  const after = await page.evaluate(() => new Promise<number>((done) => {
    let last = scrollY;
    let since = performance.now();
    const started = since;
    const tick = (now: number) => {
      if (scrollY !== last) { last = scrollY; since = now; }
      if (now - since >= 300 || now - started > 4000) done(scrollY);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  await page.waitForTimeout(3500);
  expect(Math.abs((await page.evaluate(() => scrollY)) - after)).toBeLessThan(2);
});
