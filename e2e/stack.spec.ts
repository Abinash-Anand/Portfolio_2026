import { expect, test, type Page } from "@playwright/test";

// The plane turns with scroll: aim at a tile once it is at rest, or the tile can move between aiming and the event.
async function planeAtRest(page: Page) {
  let last = "";
  await expect.poll(async () => {
    const now = await page.locator(".mx-plane").evaluate((plane) => `${getComputedStyle(plane).transform} ${plane.getBoundingClientRect().top}`);
    const settled = now === last;
    last = now;
    return settled;
  }, { intervals: [150] }).toBe(true);
}


// Engineering stack matrix (stack_wall variant "matrix", 2026-12-16; earlier: the wall, B06/M2.5). Filter chips lift one
// layer and recess the rest; focusing, hovering or tapping a tile names where the tool was used in the inspector, with
// the owner's note or the project's summary, linked to the case study; wide screens draw the traces. Simulated input
// in headless Chromium, not a physical device.

test("a filter chip lifts its layer and recesses the rest", async ({ page }) => {
  await page.goto("/about");
  const chips = page.locator(".mx-chip");
  await chips.first().scrollIntoViewIfNeeded();
  await expect(chips.first()).toHaveAttribute("aria-pressed", "true");
  const chip = chips.nth(1);
  const category = (await chip.evaluate((button) => button.firstChild?.textContent ?? ""))!.trim();
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  const inside = page.locator(".mx-tile", { has: page.locator(".mx-cat", { hasText: category }) });
  const outside = page.locator(".mx-tile[data-filter='down']");
  await expect(inside.first()).toHaveAttribute("data-filter", "up");
  expect(await outside.count()).toBeGreaterThan(0);
  await expect.poll(() => outside.last().evaluate((tile) => Number(getComputedStyle(tile).opacity))).toBeLessThan(0.4);
  await chips.first().click();
  await expect(page.locator(".mx-tile[data-filter]")).toHaveCount(0);
});

test("focusing or tapping a tile names where it was used, with the note, linked to the case study", async ({ page }, info) => {
  await page.goto("/about");
  const tile = page.locator(".mx-tile", { hasText: "TypeScript" }).first();
  await tile.scrollIntoViewIfNeeded();
  await planeAtRest(page);
  if (info.project.name === "mobile") await tile.tap(); else await tile.click();
  const inspector = page.locator(".mx-inspector");
  await expect(inspector.locator("h3")).toHaveText("TypeScript");
  if (info.project.name === "mobile") {
    // Phones: a compact sheet names the places; Details opens the rest.
    await expect(inspector.locator(".mx-insp-summary")).toBeVisible();
    await inspector.locator(".mx-insp-toggle").click();
    await expect(inspector.locator(".mx-insp-toggle")).toHaveAttribute("aria-expanded", "true");
  }
  await expect(inspector.locator(".mx-sys-detail").first()).toHaveText("Typed contracts shared by the review UI and the API");
  const link = inspector.locator(".mx-sys a").first();
  await expect(link).toHaveAttribute("href", /^\/projects\/[a-z0-9-]+$/);
  await link.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
});

test("hovering a tile lifts it, raises the tools used alongside, and draws traces to them and the inspector", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "traces and hover are for wide screens");
  await page.goto("/about");
  const tile = page.locator(".mx-tile", { hasText: "Node.js" }).first();
  await tile.scrollIntoViewIfNeeded();
  await planeAtRest(page);
  await tile.hover();
  await expect(tile).toHaveAttribute("data-state", "active");
  await expect(page.locator(".mx-insp-status span")).toHaveText(/live preview/i);
  await expect(page.locator(".mx-tile[data-state='connected']").first()).toBeVisible();
  expect(await page.locator(".mx-traces path").count()).toBeGreaterThan(2);
  await page.mouse.move(2, 2);
  await expect(page.locator(".mx-insp-status span")).toHaveText(/locked trace/i);
});

test("with reduced motion the plane lies flat and the trace pulse stands still", async ({ browser }, info) => {
  test.skip(info.project.name === "mobile", "one viewport is enough");
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/about");
  await page.locator(".mx-plane").scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator(".mx-plane").evaluate((plane) => getComputedStyle(plane).transform)).toBe("none");
  await expect.poll(() => page.locator(".mx-pulse").evaluate((path) => getComputedStyle(path).animationName)).toBe("none");
  await context.close();
});
