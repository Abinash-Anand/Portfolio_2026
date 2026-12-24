import { expect, test, type Page } from "@playwright/test";

// Events (SCHEMA_DRIVEN_ARCHITECTURE.md §8.2), with the fixture's two events: home shows them in the Work strip after
// the products; a related project opens its case study; the /events page lists all, newest first.

// Events live in the home Work strip after the products (owner review 2026-12-24; Field log left home). Press the
// switch's Events side, with sheet-rise holds released as the site's own scrollIntoViewUnheld() does, and return the
// event cards' title links: the centre caption in the carousel, every card in the grid fallback.
async function showHomeEvents(page: Page) {
  await page.waitForFunction(() => !!document.querySelector(".project-curve-block[data-ready]"));
  const events = page.locator(".project-curve-source button", { hasText: "Events" });
  await events.evaluate((element) => {
    document.documentElement.classList.add("holds-measuring");
    element.scrollIntoView({ block: "center", behavior: "instant" });
    document.documentElement.classList.remove("holds-measuring");
  });
  await events.click();
  await expect(events).toHaveAttribute("aria-pressed", "true");
  return page.locator('.project-scene.project-panel[data-kind="event"]:is([data-current], .project-curve-card) .project-scene-title a');
}

test("home shows the events after the products in the Work strip; /events lists them all", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#events")).toHaveCount(0);
  await expect(page.locator('.project-scene.project-panel[data-kind="event"]').first()).toBeAttached();
  const kinds = await page.locator(".project-curve .project-scene.project-panel, .project-curve-gridview .project-scene.project-panel").evaluateAll((items) => items.map((item) => item.getAttribute("data-kind")));
  if (kinds.includes("event")) expect(kinds.indexOf("event")).toBe(kinds.lastIndexOf("product") + 1);
  const first = await showHomeEvents(page);
  await expect(first.first()).toHaveText("Stream Hack 2025");
  await page.goto("/events");
  await expect(page.locator("main h1")).toHaveText("Events");
  await expect(page.locator(".event-year")).toHaveText(["2025", "2024"]);
});

test("an event's project link opens that case study over the events page", async ({ page }) => {
  await page.goto("/events");
  const link = page.locator(".event-outcome a", { hasText: "Northstar" });
  await link.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(page.locator("main h1")).toHaveText("Events");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/events$/);
});

test("external event links open in a new tab", async ({ page }) => {
  await page.goto("/events");
  await expect(page.locator(".event-outcome a", { hasText: "Results" })).toHaveAttribute("target", "_blank");
  await expect(page.locator(".event-outcome a", { hasText: "Results" })).toHaveAttribute("rel", /noopener/);
});
