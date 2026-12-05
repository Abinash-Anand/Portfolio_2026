import { expect, test, type Page } from "@playwright/test";

// Separate pages (SCHEMA_DRIVEN_ARCHITECTURE.md §7): every route renders its own page, links between pages are real
// links handled in place, focus moves to the new page's heading, Back/Forward restore scroll, refresh keeps the page.

const pages = [
  { path: "/projects", heading: "Projects", contains: "a.project-row" },
  { path: "/experience", heading: "Experience", contains: ".experience-grid, .experience-selector" },
  { path: "/about", heading: "About", contains: ".principle-layout" },
  { path: "/contact", heading: "Contact", contains: ".service-row" },
];
const heading = (page: Page) => page.locator("main h1");

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  return errors;
}

for (const entry of pages) {
  test(`${entry.path} loads directly, has its own title and heading, and survives refresh`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(entry.path);
    await expect(heading(page)).toHaveText(entry.heading);
    await expect(page).toHaveTitle(new RegExp(`^${entry.heading} — `));
    await expect(page.locator(entry.contains).first()).toBeAttached();
    await expect(page.locator(".page-header .page-links, .page-header nav")).toHaveCount(0); // no second menu under the title
    await expect(page.locator(".page-links--footer a[aria-current=page]")).toHaveAttribute("href", entry.path);
    await page.reload();
    await expect(heading(page)).toHaveText(entry.heading);
    expect(errors).toEqual([]);
  });
}

test("an unknown path renders the not-found page with a link home", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(heading(page)).toHaveText("Page not found");
  await expect(page).toHaveTitle(/^Page not found — /);
  await page.locator(".not-found a").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#results")).toBeAttached();
});

test("the projects page heading clears the navbar; home lists the projects once, in the hero", async ({ page }) => {
  await page.goto("/projects");
  const headingBox = await heading(page).boundingBox();
  const navbarBox = await page.locator("header.nav").boundingBox();
  expect(headingBox).not.toBeNull();
  expect(navbarBox).not.toBeNull();
  expect(headingBox!.y).toBeGreaterThanOrEqual(navbarBox!.y + navbarBox!.height);
  await page.goto("/");
  await expect(page.locator("a.project-row")).toHaveCount(0);
  await expect(page.locator(".hero-index a.hero-index-project")).not.toHaveCount(0);
  await expect(page.locator("#about, #work")).toHaveCount(0);
});

test("project outcome rows show complete sourced details without hover at desktop and phone widths", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/projects");
    const project = page.locator("a.project-row", { hasText: "Code Sentinel" });
    await expect(project).toContainText("Turns repository context into precise, traceable engineering feedback.");
    await expect(project).toContainText("Product engineering · System architecture");
    await expect(project).toContainText("PostgreSQL");
    await expect(project).toContainText("Under a minute");
    await expect(project).toContainText("static analysis on every pull request");
    await expect(project.locator(".project-cta")).toBeVisible();
    await page.keyboard.press("Tab");
    const row = page.locator("a.project-row").first();
    await row.focus();
    await expect(row).toBeFocused();
    await expect(row).toHaveCSS("outline-style", "solid");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(project.locator(".project-result")).toBeVisible();
    await expect(project.locator(".project-copy")).toHaveCSS("transform", "none");
    await page.keyboard.press("Enter");
    await expect(page.locator(".overlay.open")).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
    await page.keyboard.press("Escape");
    await expect(page.locator(".overlay.open")).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
});

test("stack tiers and usage remain visible without hover at desktop and phone widths", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const stack = page.locator("#stack");
    await expect(stack.getByRole("heading", { name: "Use daily" })).toBeVisible();
    await expect(stack.getByRole("heading", { name: "Shipped with" })).toBeVisible();
    await expect(stack.getByRole("heading", { name: "Familiar with" })).toBeVisible();
    const tool = stack.locator(".stack-tier-list li", { has: page.getByText("TypeScript", { exact: true }) });
    await expect(tool.locator("b")).toHaveText("TypeScript");
    await expect(tool.locator("span")).not.toBeEmpty();
    await expect(stack.locator("button")).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(tool).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
});

test("the index hero keeps availability, an action and the first sourced result in view at both widths", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const hero = page.locator(".hero-index");
    await expect(hero.locator("h1")).toContainText("Building software");
    await expect(hero.locator(".hero-index-availability")).toHaveText("Available for selected projects");
    const action = hero.getByRole("link", { name: /See all projects/ });
    await expect(action).toBeVisible();
    await expect(action).toHaveAttribute("href", "/projects");
    const project = hero.locator("a.hero-index-project").first();
    await expect(project).toContainText("Code Sentinel");
    await expect(project).toContainText("Under a minute");
    await expect(project).toBeInViewport();
    await expect(hero.locator(".hero-index-action")).toHaveCount(1);
    // Concept B: numbered rows, portrait at the top of the right column with "Selected work" under it, no extra
    // per-row link label.
    await expect(hero.locator(".hero-index-project-number").first()).toHaveText("01");
    await expect(hero.locator("a.hero-index-project small")).toHaveCount(0);
    const portraitBox = (await hero.locator(".hero-index-portrait").boundingBox())!;
    const labelBox = (await hero.locator(".hero-index-work-label").boundingBox())!;
    expect(labelBox.y).toBeGreaterThan(portraitBox.y + portraitBox.height - 1);
    expect(Math.abs(labelBox.x - portraitBox.x)).toBeLessThan(2);
    expect(await hero.locator(".hero-index-portrait").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(project).toBeVisible();
    await project.focus();
    await expect(project).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/projects\/code-sentinel$/);
    await expect(page.locator(".overlay.open")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".overlay.open")).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
});

test("results: one ruled row on desktop, a list on phones, no number repeated from the hero, keyboard links to sourced work", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#results");
  const row = section.locator(".results-row");
  // The hero already shows Code Sentinel's "Under a minute"; the results leave it out.
  await expect(page.locator(".hero-index")).toContainText("Under a minute");
  await expect(row).not.toContainText("Under a minute");
  await expect(row.locator("li")).toHaveCount(2);
  const tops = await row.locator("li").evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)));
  if (page.viewportSize()!.width <= 800) expect(tops[1]).toBeGreaterThan(tops[0]);
  else expect(new Set(tops).size).toBe(1);
  expect(await row.evaluate((element) => getComputedStyle(element).borderLeftWidth)).toBe("0px"); // no boxed grid

  const project = row.getByRole("link", { name: /Northstar/ });
  await expect(project).toContainText("4,200");
  await expect(project).toHaveAttribute("href", "/projects/northstar");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await project.focus();
  await expect(project).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/northstar$/);
  await expect(page.locator(".overlay.open")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
});

test("numbers first role results deep-link to the matching experience entry", async ({ page }) => {
  await page.goto("/");
  const role = page.locator("#results .results-row").getByRole("link", { name: /Aperture Systems/ });
  await expect(role).toHaveAttribute("href", "/experience#aperture-systems");
  await role.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/experience#aperture-systems$/);
  await expect(page.locator(".experience-panel-company")).toHaveText("Aperture Systems");
});

test("the shorter experience scene still lets every year select its role", async ({ page }) => {
  await page.goto("/");
  const track = page.locator(".experience-track");
  const years = track.locator(".experience-year");
  await expect(years).toHaveCount(3);
  if (await page.evaluate(() => innerWidth > 800)) {
    expect(await track.evaluate((element) => Math.round(element.clientHeight / innerHeight * 100))).toBe(165);
  }
  const company = page.locator(".experience-panel-company");
  let previousCompany = await company.textContent();
  for (let index = 1; index < 3; index++) {
    await years.nth(index).click();
    await expect(years.nth(index)).toHaveAttribute("aria-current", "true");
    await expect(company).not.toHaveText(previousCompany ?? "");
    previousCompany = await company.textContent();
  }
});

test("About shows complete education ranges and the home copy avoids interaction instructions", async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator(".education-year")).toHaveText([/^2016–2019 · /, /^2019–2021 · /]);
  await expect(page.locator(".education-indicator, .education-track")).toHaveCount(0); // compact list, no scroll track
  await page.goto("/");
  await expect(page.getByText(/scroll to explore|hover or focus|scroll to change year/i)).toHaveCount(0);
});

test("page links navigate in place, move focus to the heading, announce the page and keep Back/Forward scroll", async ({ page }) => {
  await page.goto("/projects");
  const before = await page.evaluate(() => performance.getEntriesByType("navigation").length);
  await page.evaluate(() => scrollTo({ top: 200, behavior: "instant" }));
  // The position saved in this history entry once scrolling has settled (layout may nudge it from 200).
  await page.waitForFunction(() => { const saved = (history.state as { scroll?: number } | null)?.scroll; return typeof saved === "number" && saved > 0 && saved === scrollY; });
  const saved = await page.evaluate(() => scrollY);
  const about = page.locator(".page-links--footer a", { hasText: "About" });
  // Click in place; Playwright's click would first scroll the footer into view (smoothly), changing the position that
  // Back should restore.
  await about.evaluate((link: HTMLElement) => link.click());
  await expect(page).toHaveURL(/\/about$/);
  await expect(heading(page)).toHaveText("About");
  await expect(heading(page)).toBeFocused();
  await expect(page.locator("[role=status]")).toHaveText(/^About — /);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(before);
  await page.goBack();
  await expect(heading(page)).toHaveText("Projects");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(saved);
  await page.goForward();
  await expect(heading(page)).toHaveText("About");
});

test("keyboard: the navbar links open their pages with Enter (behind the Menu disclosure on phones)", async ({ page }) => {
  await page.goto("/contact");
  const toggle = page.locator(".nav-menu-toggle");
  if (await toggle.isVisible()) {
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
  const link = page.locator("header.nav nav a", { hasText: "Experience" });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText("Experience");
  await expect(heading(page)).toBeFocused();
  await expect(page.locator("header.nav nav")).toBeVisible({ visible: !(await toggle.isVisible()) }); // the menu closed
});

test("phones: the Menu disclosure shows every page, marks the current one and closes with Escape", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 800, "the navbar shows its links above 800 px");
  await page.goto("/about");
  const toggle = page.locator(".nav-menu-toggle");
  const menu = page.locator("header.nav nav");
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveText("Menu");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveText("Close");
  await expect(menu.locator("a")).toHaveText(["Projects", "About", "Experience"]);
  await expect(menu.locator("a[aria-current=page]")).toHaveText("About");
  for (const link of await menu.locator("a").all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await menu.locator("a", { hasText: "Projects" }).click();
  await expect(heading(page)).toHaveText("Projects");
  await expect(menu).toBeHidden();
});

test("a project opens over the projects page and closing returns to it", async ({ page }) => {
  await page.goto("/projects");
  const row = page.locator("a.project-row").first();
  await row.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await row.click();
  await expect(page.locator(".overlay.open")).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+$/);
  await expect(heading(page)).toHaveText("Projects");
  await page.keyboard.press("Escape");
  await expect(page.locator(".overlay.open")).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects$/);
  await expect(heading(page)).toHaveText("Projects");
});

test("desktop navbar: off the home page items open their pages; the wordmark goes home", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 800, "the primary links are hidden below 800 px; page links cover mobile");
  await page.goto("/about");
  const nav = page.locator("header.nav nav a");
  await expect(nav.filter({ hasText: "About" })).toHaveAttribute("aria-current", "page");
  await nav.filter({ hasText: "Projects" }).click();
  await expect(heading(page)).toHaveText("Projects");
  await page.locator("header.nav .wordmark").click();
  await expect(page).toHaveURL(/\/$/);
  // The navbar items are pages everywhere, home included (home no longer holds those sections).
  await expect(page.locator("header.nav nav a").first()).toHaveAttribute("href", "/projects");
});
