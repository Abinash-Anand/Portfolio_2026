import { expect, test } from "@playwright/test";

// Exploded stack (redesign SPEC §2.5): one plane per tier, the plane of the chapter being read is active, choosing a
// plane brings its chapter, and with reduced motion the stack is a flat list in reading order. Simulated input only.

const overlay = (page: import("@playwright/test").Page) => page.locator(".overlay.open");
/** The overlay finishes opening (it then moves focus to Close) before anyone reads or scrolls it. */
const opened = async (page: import("@playwright/test").Page) => { await expect(overlay(page).getByRole("button", { name: /close/i })).toBeFocused(); await expect(overlay(page).locator(".cs-plane").first()).toBeAttached(); };

test("each tier is a plane; reading a chapter activates its plane; choosing a plane brings its chapter", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const planes = overlay(page).locator(".cs-plane");
  await expect(planes).toHaveCount(3);
  await expect(planes.first()).toHaveAccessibleName(/Presentation layer: Review console/);
  await overlay(page).locator('[data-part="backend"]').evaluate((part) => {
    const scroller = part.closest(".overlay-scroll")!;
    scroller.scrollTo({ top: scroller.scrollTop + part.getBoundingClientRect().top - innerHeight * 0.3, behavior: "instant" });
  });
  const current = await overlay(page).locator('.cs-index a[aria-current="location"]').getAttribute("data-to");
  const tier = Number(await overlay(page).locator(`[data-part="${current}"]`).getAttribute("data-tier"));
  await expect(planes.nth(tier)).toHaveAttribute("aria-pressed", "true");
  await expect(overlay(page).locator('.cs-plane[aria-pressed="true"]')).toHaveCount(1);
  // Planes overlap in 3D, so the click is dispatched on the plane itself rather than at screen coordinates.
  await planes.first().evaluate((plane: HTMLElement) => plane.click());
  await expect(overlay(page).locator('[data-part="frontend"]')).toBeFocused();
  await expect(planes.first()).toHaveAttribute("aria-pressed", "true");
  await expect(overlay(page).locator('.cs-index a[data-to="frontend"]')).toHaveAttribute("aria-current", "location");
});

test("planes are reachable and usable from the keyboard", async ({ page }) => {
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const last = overlay(page).locator(".cs-plane").last();
  await last.focus();
  await page.keyboard.press("Enter");
  await expect(overlay(page).locator('[data-part="tier-2"]')).toBeFocused();
});

test("reduced motion: the stack is a flat list, top tier first, nothing transformed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/code-sentinel");
  await opened(page);
  const planes = overlay(page).locator(".cs-plane");
  await expect(planes).toHaveCount(3);
  const boxes = await planes.evaluateAll((nodes) => nodes.map((node) => ({ top: node.getBoundingClientRect().top, transform: getComputedStyle(node).transform, opacity: getComputedStyle(node).opacity })));
  expect(boxes[0]!.top).toBeLessThan(boxes[1]!.top);
  expect(boxes[1]!.top).toBeLessThan(boxes[2]!.top);
  for (const box of boxes) { expect(box.transform).toBe("none"); expect(box.opacity).toBe("1"); }
});
