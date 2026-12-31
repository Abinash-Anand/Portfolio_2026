import { expect, test } from "@playwright/test";

// Website audit (2026-12-31, auditTaskList.md): skip link, 24 px targets, link names that say where they go, the
// dark sections' numbers, what the owner is looking for on the first screen, and the Impressum and privacy pages.
// Fixture content (sample person "Alex Morgan"). Headless Chromium, simulated keyboard and mouse; not a physical device.

test("the first Tab reaches a visible skip link that moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box && box.y >= 0 && box.height >= 24, "visible on focus").toBeTruthy();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("the role facts are on the home page's first screen, and in Contact", async ({ page }) => {
  await page.goto("/");
  const facts = page.locator(".hero-cine-facts");
  await expect(facts.locator("dt")).toHaveText(["Looking for", "Hours", "From", "Languages"]);
  await expect(facts.locator("dd").first()).toHaveText("Working-student role");
  const box = await facts.boundingBox();
  const viewport = page.viewportSize()!;
  expect(box && box.y + box.height <= viewport.height, `facts end at ${box && box.y + box.height}, screen is ${viewport.height}`).toBeTruthy();
  await expect(page.locator(".contact-facts dd")).toHaveText(["Working-student role", "20 per week", "April 2027", "English C1 · German B1"]);
});

test("the logo and Back to top are at least 24 px tall", async ({ page }) => {
  await page.goto("/");
  for (const target of [page.locator(".wordmark").first(), page.locator("footer > a").last()]) {
    const box = await target.boundingBox();
    expect(box && box.height >= 24, `height ${box?.height}`).toBeTruthy();
  }
});

test("links that share the words Open the case study say which project they open", async ({ page }) => {
  await page.goto("/");
  // The proofs sit inside the How-I-engineer folds (closed until opened), so read the links' text, which is their name.
  await expect(page.locator("a.capability-proof-go").first()).toBeAttached();
  const names = await page.locator("a.capability-proof-go").evaluateAll((items) => items.map((item) => item.textContent?.replace("↗", "").trim() ?? ""));
  const caseStudies = names.filter((name) => name.startsWith("Open the case study"));
  expect(caseStudies.length).toBeGreaterThan(1);
  for (const name of caseStudies) expect(name).toMatch(/^Open the case study: \S/);
});

test("the footer links to the Impressum and privacy pages, which show their text", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer .footer-legal")).toHaveText(["Impressum", "Privacy"]);
  await page.goto("/impressum");
  await expect(page.getByRole("heading", { level: 1, name: "Impressum" })).toBeVisible();
  await expect(page.locator(".prose h2")).toHaveText(["Responsible for this site", "Contact"]);
  // An address keeps its line breaks inside one paragraph.
  await expect(page.locator(".prose p").first()).toHaveText("Alex MorganSample Street 100000 Sample City");
  await expect(page.locator(".prose p").first().locator("br")).toHaveCount(2);
  await expect(page).toHaveTitle(/^Impressum — /);
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
});

test("section numbers on dark sections reach 4.5:1 contrast", async ({ page }) => {
  await page.goto("/");
  const ratios = await page.evaluate(() => {
    const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = ([r, g, b]: number[]) => {
      const channel = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    return [...document.querySelectorAll(".projects .section-kicker span:first-child, .experience .section-kicker span:first-child")].map((element) => {
      let node: Element | null = element;
      let background = "rgba(0, 0, 0, 0)";
      while (node && (background = getComputedStyle(node).backgroundColor) === "rgba(0, 0, 0, 0)") node = node.parentElement;
      const [a, b] = [luminance(rgb(getComputedStyle(element).color)), luminance(rgb(background))].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05);
    });
  });
  expect(ratios.length).toBeGreaterThan(0);
  for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
});
