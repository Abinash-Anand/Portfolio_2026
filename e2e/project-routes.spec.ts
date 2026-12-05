import { expect, test, type Page } from "@playwright/test";

// Project case-study routes: the URL decides which project the shared DetailOverlay shows. These checks pin the
// overlay lifecycle (open, Close, Escape, Back/Forward, body lock, focus return) to the URL in both directions.

const overlay = (page: Page) => page.locator(".overlay.open");
const row = (page: Page, title: string) => page.locator("a.project-row", { hasText: title }).first();
const path = (page: Page) => new URL(page.url()).pathname + new URL(page.url()).hash;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
}

/** The page uses smooth anchor scrolling; jump instantly so a click never lands mid-scroll. */
async function showRow(page: Page, title: string) {
  await page.evaluate(() => document.querySelector("#work")?.scrollIntoView({ behavior: "instant" }));
  const target = row(page, title);
  await target.evaluate((element) => element.parentElement?.scrollIntoView({ behavior: "instant", block: "start" }));
  await expect(target).toBeInViewport();
  return target;
}

async function openFromIndex(page: Page, title: string) {
  await page.goto("/");
  await (await showRow(page, title)).click();
  await expect(overlay(page)).toBeVisible();
}

test("a row click opens the project at its own URL and Escape returns to the index where it was", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  const target = await showRow(page, "Northstar");
  const scrollBefore = await page.evaluate(() => scrollY);
  await target.click();
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await expect(page.locator("body")).toHaveClass(/overlay-open/);
  await expect(page).toHaveTitle(/^Northstar — /);
  // Phase 1a: a project with a case-study graph shows it once, without the narrative strip.
  await expect(overlay(page).locator(".cs-diagram")).toHaveCount(1);
  await expect(overlay(page).locator(".architecture-flow")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await expect(page.locator("body")).not.toHaveClass(/overlay-open/);
  expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);
  await expect(target).toBeFocused();
  expect(errors).toEqual([]);
});

test("Back closes, Forward reopens, Close goes back exactly one entry", async ({ page }) => {
  await openFromIndex(page, "Code Sentinel");
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
  await page.goBack();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await page.goForward();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Code Sentinel");
  await overlay(page).getByRole("button", { name: /close/i }).click();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
});

test("closing twice in a row never leaves the site", async ({ page }) => {
  await openFromIndex(page, "Code Sentinel");
  const origin = new URL(page.url()).origin;
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await expect(overlay(page)).toHaveCount(0);
  expect(new URL(page.url()).origin).toBe(origin);
  expect(path(page)).toBe("/");
});

test("a direct link loads the project, survives refresh, and closing returns to its first home source", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/projects/northstar");
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await page.reload();
  await expect(overlay(page).locator(".detail-title")).toHaveText("Northstar");
  await expect(page).toHaveTitle(/^Northstar — /);
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await expect(page).toHaveTitle(/ · /, { timeout: 2_000 });
  expect(await page.title()).not.toMatch(/Northstar/);
  const target = page.locator('a[href="/projects/northstar"]').first();
  await expect(target).toHaveClass(/result-tile/);
  await expect(target).toBeInViewport();
  await expect(target).toBeFocused();
  expect(errors).toEqual([]);
});

test("an unknown project URL falls back to the index", async ({ page }) => {
  await page.goto("/projects/does-not-exist");
  await expect(page.locator("#work")).toBeAttached();
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
});

test("modified clicks keep native link behaviour; only a plain click is handled in place", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "modifier clicks are a desktop pointer behaviour");
  await page.goto("/");
  const target = await showRow(page, "Code Sentinel");
  // Whether the app called preventDefault decides whether the browser follows the link (new tab/window) natively.
  // Probed with a window listener that runs after React's handler and then cancels, so this page never navigates.
  const handled = (init: MouseEventInit) => target.evaluate((anchor, init) => {
    let prevented: boolean | null = null;
    addEventListener("click", (event) => { prevented = event.defaultPrevented; event.preventDefault(); }, { once: true });
    anchor.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
    return prevented;
  }, init);
  for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"] as const) {
    expect(await handled({ [modifier]: true }), modifier).toBe(false);
  }
  expect(await handled({ button: 1 }), "middle button").toBe(false);
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  expect(await target.getAttribute("href")).toBe("/projects/code-sentinel");
  expect(await handled({})).toBe(true);
  await expect(overlay(page)).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
});

test("hash navigation still works after a project has been opened and closed", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "primary navigation links are hidden at ≤800 px by design");
  await openFromIndex(page, "Code Sentinel");
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  await page.locator(".nav nav a").first().click();
  await expect(page).toHaveURL(/\/#[\w-]+$/);
});

test("reduced motion: open and close still work and content is visible", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await openFromIndex(page, "Northstar");
  await expect(overlay(page).locator(".detail-title")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overlay(page)).toHaveCount(0);
  expect(path(page)).toBe("/");
  await context.close();
});

test("no horizontal overflow on the index or an open project", async ({ page }) => {
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  await page.goto("/");
  expect(await overflow()).toBe(false);
  await page.goto("/projects/northstar");
  await expect(overlay(page)).toBeVisible();
  expect(await overflow()).toBe(false);
});

test("the chapter rail advances through all four chapters as the overlay scrolls, and back", async ({ page }) => {
  await page.goto("/projects/northstar");
  await expect(overlay(page)).toBeVisible();
  const rail = overlay(page).locator(".case-progress span");
  await expect(rail).toHaveCount(4);
  const visit = async (step: number) => {
    await overlay(page).locator(`[data-story-step="${step}"]`).evaluate((section) => {
      const scroller = section.closest(".overlay-scroll")!;
      scroller.scrollTo({ top: scroller.scrollTop + section.getBoundingClientRect().top - innerHeight * 0.3, behavior: "instant" });
    });
    await expect(rail.nth(step)).toHaveClass(/active/);
  };
  for (const step of [0, 1, 2, 3, 1, 0]) await visit(step);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
