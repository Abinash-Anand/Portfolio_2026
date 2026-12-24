import { expect, test, type Page } from "@playwright/test";

// The design task list (designTaskList.md, owner: "implement all of those exactly as it is", 2026-12-24):
// DS1 Experience as a folding vertical carousel, DS2 How I engineer (capabilities with their evidence) on the same fold,
// DS3 the work strip without a Carousel / Grid switch. Each fold needs hardware WebGL; without it (headless Chromium
// included), under reduced motion and on short screens, the calm list carries the same content.

const section = (page: Page) => page.locator("#engineering");

async function reach(page: Page, selector: string) {
  const target = page.locator(selector).first();
  await target.evaluate((element) => element.scrollIntoView({ behavior: "instant", block: "start" }));
  return target;
}

test("home runs Work, Experience, How I engineer, Field log in that order, with no stack or capability rows", async ({ page }) => {
  await page.goto("/");
  const order = await page.evaluate(() => [...document.querySelectorAll("main section[id]")].map((element) => element.id));
  const at = order.indexOf("work");
  expect(order.slice(at, at + 3)).toEqual(["work", "experience", "engineering"]);
  expect(order).not.toContain("stack");
  expect(order).not.toContain("services");
  await expect(page.locator(".service-row")).toHaveCount(0);
});

test("the work strip offers visitors no view switch", async ({ page }) => {
  await page.goto("/");
  await page.locator(".project-scenes").first().waitFor();
  await expect(page.locator(".project-curve-views")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^(Carousel|Grid)$/ })).toHaveCount(0);
});

test("every capability is reachable by keyboard and screen readers, with its proof and tools", async ({ page }) => {
  await page.goto("/");
  await reach(page, "#engineering");
  const block = section(page).locator(".capability-fold-block");
  await expect(block).toHaveAttribute("data-mode", /drum|flat/);
  for (const title of ["Product Engineering", "Frontend Engineering", "Full-stack Development", "AI-assisted Software", "Technical Prototyping"]) {
    await expect(section(page)).toContainText(title);
  }
  await expect(section(page)).toContainText("Code Sentinel");
  await expect(section(page)).toContainText("TypeScript");
});

test("the card in focus opens its sheet; Escape closes it and gives focus back", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "fine pointer");
  await page.goto("/");
  await reach(page, "#engineering");
  const block = section(page).locator(".capability-fold-block");
  // Headless Chromium draws WebGL on the CPU (SwiftShader), which gets the calm list; this runs on a GPU browser.
  test.skip((await block.getAttribute("data-mode")) !== "drum", "the fold needs a hardware WebGL renderer");
  await reach(page, ".capability-fold");
  const open = section(page).locator(".capability-fold-open");
  await open.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("Product Engineering");
  await expect(page.locator("body")).toHaveClass(/overlay-open/);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveClass(/overlay-open/);
  await expect(open).toBeFocused();
});

test("with reduced motion both sections are calm lists, and a proof opens its case study", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await reach(page, "#experience");
  await expect(page.locator(".experience-fold")).toBeHidden();
  await expect(page.locator(".experience-panel-expand:visible").first()).toBeVisible();
  await reach(page, "#engineering");
  await expect(page.locator(".capability-fold")).toBeHidden();
  const rows = page.locator(".capability-row");
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toBeVisible();
  await rows.first().getByRole("link", { name: /Open the case study/ }).click();
  await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
  await context.close();
});
