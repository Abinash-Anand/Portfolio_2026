import { expect, test, type Page } from "@playwright/test";

// Floating preview (redesign SPEC §2.2): follows a fine pointer over a project or event row, sits beside a row focused
// from the keyboard, never opens on touch, and appears without movement under reduced motion. Simulated input only.

const card = (page: Page) => page.locator(".preview-card");
const position = (page: Page) => card(page).evaluate((node) => { const box = node.getBoundingClientRect(); return { x: box.x, y: box.y }; });

test("a project row with architecture tiers shows a preview that follows the pointer and closes on leave", async ({ page, isMobile }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  const row = page.locator("a.project-row", { hasText: "Code Sentinel" });
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 20);
  await page.mouse.move(box.x + 220, box.y + 30);
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toHaveAttribute("aria-hidden", "true");
  await expect(card(page).locator(".preview-tier-name")).toHaveText(["Presentation", "Application", "Delivery"]);
  await expect.poll(async () => (await position(page)).x).toBeCloseTo(box.x + 220 + 24, 0);
  await page.mouse.move(box.x + 420, box.y + 40, { steps: 4 });
  await expect.poll(async () => (await position(page)).x).toBeCloseTo(box.x + 420 + 24, 0);
  await page.mouse.move(box.x + 200, box.y - 200);
  await expect(card(page)).toHaveCount(0);
  expect(isMobile).toBe(false);
});

test("a project row without tiers shows no preview", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  const row = page.locator("a.project-row").nth(1);
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 20);
  await page.mouse.move(box.x + 210, box.y + 25);
  await expect(card(page)).toHaveCount(0);
});

test("keyboard focus places the preview beside the row; blur removes it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "keyboard placement is a desktop layout");
  await page.goto("/projects");
  const row = page.locator("a.project-row", { hasText: "Code Sentinel" });
  await row.evaluate((node: HTMLElement) => node.scrollIntoView({ block: "center" }));
  await page.keyboard.press("Tab");
  await row.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(row).toBeFocused();
  await expect(card(page)).toBeVisible();
  const rowBox = (await row.boundingBox())!;
  const cardBox = (await card(page).boundingBox())!;
  expect(Math.round(cardBox.x + cardBox.width)).toBeLessThanOrEqual(Math.round(rowBox.x + rowBox.width) + 1);
  expect(Math.abs(cardBox.y - rowBox.y)).toBeLessThan(40);
  await page.keyboard.press("Tab");
  await expect(card(page)).toHaveCount(0);
});

test("touch never opens a preview: the row opens the case study directly", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch project");
  await page.goto("/projects");
  await page.locator("a.project-row", { hasText: "Code Sentinel" }).tap();
  await expect(card(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
});

test("reduced motion: the preview appears in place without easing", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  const box = (await page.locator("a.project-row", { hasText: "Code Sentinel" }).boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 20);
  await page.mouse.move(box.x + 310, box.y + 22);
  await expect(card(page)).toBeVisible();
  await page.mouse.move(box.x + 600, box.y + 30);
  await page.waitForTimeout(50);
  expect(Math.round((await position(page)).x)).toBe(Math.round(box.x + 600 + 24));
});

test("an event row with moments previews them", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/events");
  const row = page.locator(".event-row", { hasText: "Stream Hack 2025" });
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 20);
  await page.mouse.move(box.x + 310, box.y + 24);
  await expect(card(page).locator(".preview-tier-parts")).toHaveText(["Kickoff", "Demo"]);
});
