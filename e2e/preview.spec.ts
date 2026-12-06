import { expect, test, type Page } from "@playwright/test";

// The preview card (B10, M1.8) on the Projects page's rows: follows a fine pointer, never opens on touch, appears
// without movement under reduced motion. Field-log events show their moments inside their own cards (M2.4) and open no
// floating card. Simulated input only.

const card = (page: Page) => page.locator(".preview-card");
const position = (page: Page) => card(page).evaluate((node) => { const box = node.getBoundingClientRect(); return { x: box.x, y: box.y }; });
const eventRow = (page: Page) => page.locator("a.project-row", { hasText: "Code Sentinel" });

test("field-log cards show their moments in place and open no floating preview; a click opens the event", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/events");
  const eventCard = page.locator(".event-row", { hasText: "Stream Hack 2025" });
  const box = (await eventCard.boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 20);
  await page.mouse.move(box.x + 220, box.y + 30);
  await expect(card(page)).toHaveCount(0);
  await expect(eventCard.locator(".event-moments")).toBeVisible();
  await page.mouse.click(box.x + box.width - 40, box.y + 40);
  await expect(page).toHaveURL(/\/events\/stream-hack-2025$/);
});

test("a project row previews its outcome and key number and follows the pointer; leaving closes it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  const box = (await eventRow(page).boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 20);
  await page.mouse.move(box.x + 310, box.y + 24);
  await expect(card(page)).toHaveAttribute("aria-hidden", "true");
  await expect(card(page).locator(".preview-line")).not.toBeEmpty();
  await expect(card(page).locator(".preview-media")).toHaveCount(1);
  await page.mouse.move(box.x + 500, box.y + 30, { steps: 4 });
  await expect.poll(async () => (await position(page)).x).toBeCloseTo(box.x + 500 + 24, 0);
  // It sits below the row it previews, or above it when there is no room: never over the row text.
  const rowBox = (await eventRow(page).boundingBox())!;
  const cardBox = await card(page).evaluate((node) => { const box = node.getBoundingClientRect(); return { top: box.top, bottom: box.bottom }; });
  expect(cardBox.top >= rowBox.y + rowBox.height - 1 || cardBox.bottom <= rowBox.y + 1).toBe(true);
  await page.mouse.move(box.x + 200, box.y - 300);
  await expect(card(page)).toHaveCount(0);
});

test("touch never opens a preview", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch project");
  await page.goto("/projects");
  await eventRow(page).tap();
  await expect(card(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
});

test("reduced motion: the preview appears in place without easing", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  const box = (await eventRow(page).boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 20);
  await page.mouse.move(box.x + 310, box.y + 22);
  await expect(card(page)).toBeVisible();
  await page.mouse.move(box.x + 600, box.y + 30);
  await page.waitForTimeout(50);
  expect(Math.round((await position(page)).x)).toBe(Math.round(box.x + 600 + 24));
});

test("the card is 480 px with media, one line and a key fact, and flips left at the screen edge (M1.8)", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  const box = (await eventRow(page).boundingBox())!;
  await page.mouse.move(box.x + 300, box.y + 20);
  await page.mouse.move(box.x + 310, box.y + 24);
  await expect(card(page)).toBeVisible();
  expect(await card(page).evaluate((node) => (node as HTMLElement).offsetWidth)).toBe(480);
  await expect(card(page).locator(".preview-media")).toHaveCount(1);
  await expect(card(page).locator(".preview-line")).toHaveCount(1);
  // Near the right edge of the screen the card moves to the left of the pointer.
  const edge = box.x + box.width - 10;
  await page.mouse.move(edge, box.y + 24, { steps: 4 });
  await expect.poll(async () => Math.round((await position(page)).x + 480)).toBeLessThanOrEqual(Math.round(edge - 24 + 1));
});

test("keyboard focus shows the card beside the row; Escape and blur hide it; nothing shifts (M1.8)", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer only");
  await page.goto("/projects");
  const link = eventRow(page);
  await link.focus();
  await page.keyboard.press("Shift+Tab");
  const before = (await eventRow(page).boundingBox())!;
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(card(page)).toBeVisible();
  expect(await card(page).getAttribute("data-anchor")).toBe("focus");
  const after = (await eventRow(page).boundingBox())!;
  expect(after.y).toBeCloseTo(before.y, 0);
  expect(after.height).toBeCloseTo(before.height, 0);
  await page.keyboard.press("Escape");
  await expect(card(page)).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(card(page)).toBeVisible();
  await link.evaluate((element) => (element as HTMLElement).blur());
  await expect(card(page)).toHaveCount(0);
});
