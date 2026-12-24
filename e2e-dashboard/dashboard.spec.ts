import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { outbox } from "../playwright.dashboard.config";

// Sign in and enroll the virtual passkey once, persist the authenticated cookies for the editing tests, then exercise
// sign-out and passkey sign-in separately. Production auth rate limits stay enabled throughout.
test.describe.configure({ mode: "serial" });

const API = "http://localhost:3100/api";
let authContext: BrowserContext;
let authPage: Page;
let context: BrowserContext;
let page: Page;
const sessionState = resolve("test-results/dashboard-owner-session.json");
const snapshot = async () => (await (await fetch(`${API}/public/snapshot`, { headers: { authorization: `Bearer ${"b".repeat(40)}` } })).json());
// Projects hidden in portfolio.json (metadata.hidden) are imported and editable but left out of the published site.
const hiddenInRepo = (JSON.parse(readFileSync(resolve("portfolio.json"), "utf8")).projects as { slug: string; metadata: { hidden?: boolean } }[]).filter((project) => project.metadata.hidden).map((project) => project.slug);
const shown = (slug: string) => !hiddenInRepo.includes(slug);

/** The newest sign-in link the API's console email adapter wrote to the outbox file. */
function latestSignInLink(): string {
  const messages = existsSync(outbox) ? readFileSync(outbox, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const link = /#\/link\?token=[a-f0-9]{64}/.exec([...messages].reverse().find((message) => /sign-in link/.test(message.subject))?.text ?? "")?.[0];
  if (!link) throw new Error("no sign-in link in the outbox");
  return link;
}

test.beforeAll(async ({ browser }) => {
  rmSync(outbox, { force: true });
  rmSync(sessionState, { force: true });
  authContext = await browser.newContext();
  authPage = await authContext.newPage();
  context = authContext;
  page = authPage;
  const cdp = await authContext.newCDPSession(authPage);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
});
test.afterAll(async () => {
  await context.close();
  if (context !== authContext) await authContext.close();
  rmSync(sessionState, { force: true });
});

/** Project and event editors are tabbed (D3.1); fields live on the tab of the case-study part they fill. */
const openTab = (name: string) => page.getByRole("tab", { name: new RegExp(`^${name}`) }).click();

test("first visit: an email link signs the owner in, then this device's passkey is added", async ({ browser }) => {
  await page.goto("/admin/");
  await expect(page.getByText("No passkey yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign in with an email link" }).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  await page.getByLabel("Email").fill("someone@else.dev");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address can sign in, a link is on its way.")).toBeVisible();
  expect(existsSync(outbox) && /sign-in link/.test(readFileSync(outbox, "utf8"))).toBe(false);
  await expect(page.getByRole("status")).toBeFocused();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Sign in with an email link" }).click();
  await page.getByLabel("Email").fill("owner@e2e-owner.dev");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByText("If that address can sign in, a link is on its way.")).toBeVisible();

  const link = latestSignInLink();
  await page.goto(`/admin/${link}`);
  await expect(page.getByRole("heading", { name: "Continue to your dashboard" })).toBeVisible();
  expect(await (await page.request.get("/api/auth/status")).json()).toMatchObject({ signedIn: false });   // opening the link alone does nothing
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Add this device" })).toBeVisible();
  await page.getByLabel("Name this device").fill("E2E laptop");
  await page.getByRole("button", { name: "Add passkey" }).click();
  await expect(page.getByRole("heading", { name: "Import your current site" })).toBeVisible();

  const stranger = await authContext.browser()!.newContext();   // signed out, like another device
  const reuse = await stranger.newPage();
  await reuse.goto(`/admin/${link}`);
  await reuse.getByRole("button", { name: "Continue" }).click();
  await expect(reuse.getByRole("alert")).toContainText("expired or was already used");
  await stranger.close();

  // Persist the authenticated cookies once; the dashboard tests below all reuse this session instead of repeating sign-in.
  await authContext.storageState({ path: sessionState });
  context = await browser.newContext({ storageState: sessionState });
  page = await context.newPage();
  await page.goto("/admin/");
  await expect(page.getByRole("heading", { name: "Import your current site" })).toBeVisible();
});

test("importing portfolio.json makes every project editable and publishes it once", async () => {
  await page.setInputFiles("input[type=file]", resolve("portfolio.json"));
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(page.locator(".row-title")).toHaveCount(4);
  await expect(page.locator(".row").filter({ hasText: "FounderX" })).toContainText("Incomplete: not shown on the site");
  expect((await snapshot()).document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx"].filter(shown));
});

test("dashboard screens: no axe violations and no sideways scrolling at 1440 and 390 px (D6.2)", async () => {
  test.setTimeout(120_000);
  // Runs early, before the editing tests use up the per-minute request limit (it stays on, as in production).
  await page.goto("/admin/#/events");
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Title").fill("Axe Meetup");
  await page.getByLabel("Start date").fill("2026-06-01");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/events\/axe-meetup$/);
  const screens: [string, string?][] = [
    ["projects"], ["projects/synthgraph", "Essentials"], ["projects/synthgraph", "Story"], ["projects/synthgraph", "Architecture"], ["projects/synthgraph", "Decisions"],
    ["projects/synthgraph", "Learnings"], ["projects/synthgraph", "Links & settings"], ["events"], ["events/axe-meetup", "Essentials"], ["events/axe-meetup", "Moments"],
    ["site"], ["site/experience"], ["site/projectDetail"], ["site/hero"], ["account"], ["publish"],
  ];
  const problems: string[] = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const [route, tab] of screens) {
      // In-app navigation, as the owner moves around (a full reload per screen would also refetch the overview).
      await page.evaluate((hash) => { location.hash = hash; }, `#/${route}`);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("h1").first(), route).toBeVisible();
      if (tab) await openTab(tab);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      for (const violation of axe.violations) problems.push(`${width} ${route}${tab ? ` [${tab}]` : ""}: ${violation.id} — ${violation.nodes.slice(0, 3).map((node) => node.target.join(" ")).join(" | ")}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) problems.push(`${width} ${route}${tab ? ` [${tab}]` : ""}: scrolls sideways by ${overflow}px`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/#/events/axe-meetup");
  await openTab("Links & related project");
  await page.getByRole("button", { name: "Delete event" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete event" }).click();
  await expect(page).toHaveURL(/#\/events$/);
  await page.goto("/admin/#/projects");   // where the next test starts
  expect(problems).toEqual([]);
});

test("editing a project saves a private draft; invalid JSON blocks saving with the reason", async () => {
  await page.locator(".row-title", { hasText: "ParkRabbit" }).click();
  await expect(page.getByLabel("Featured in home hero")).toBeChecked();
  await page.getByLabel("Summary").fill("Edited in the dashboard e2e test.");
  await page.getByLabel("Outcome").fill("Pushes parking updates in real time.");
  const result = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Headline result$/ }) });
  await result.getByLabel("Include").check();
  await result.getByLabel("Value").fill("500+");
  await result.getByLabel("Label").fill("concurrent state updates");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await expect(page.locator(".sidebar nav b")).toHaveText("1");
  expect((await snapshot()).document.projects[1].metadata.summary).not.toBe("Edited in the dashboard e2e test.");

  await openTab("Links & settings");
  await page.locator("summary", { hasText: "Advanced (JSON)" }).click();
  const advanced = page.locator("textarea.code");
  const original = await advanced.inputValue();
  await advanced.fill("{ not json");
  await expect(page.getByRole("alert")).toContainText("not valid JSON");
  await expect(page.getByRole("button", { name: /Save draft/ })).toBeDisabled();
  await advanced.fill(JSON.stringify({ ...JSON.parse(original), narrative: { problem: 7 } }));
  await expect(page.getByRole("alert")).toContainText("narrative");
  await advanced.fill(original);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a new project appears on the site only after it is shown and published", async () => {
  await page.goto("/admin/#/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Title").fill("Field Notes");
  await expect(page.getByLabel("Slug")).toHaveValue("field-notes");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/projects\/field-notes$/);
  await page.getByLabel("Summary").fill("A new product created in the dashboard.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await openTab("Links & settings");
  await page.getByLabel("Shown on site").check();
  await page.getByRole("button", { name: "Save visibility and links" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();

  await page.goto("/admin/#/publish");
  await expect(page.getByText("Field Notes")).toBeVisible();
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const published = await snapshot();
  expect(published.document.projects.map((project: { slug: string }) => project.slug)).toEqual(["synthgraph", "parkrabbit", "eber-app", "founderx", "field-notes"].filter(shown));
  expect(published.document.projects[1].metadata.summary).toBe("Edited in the dashboard e2e test.");
  expect(published.document.projects[1].metadata.outcome).toBe("Pushes parking updates in real time.");
  expect(published.document.projects[1].metadata.result).toEqual({ value: "500+", label: "concurrent state updates" });
});

test("an event and a project's disciplines and case study are forms; both publish and preview", async () => {
  await page.goto("/admin/#/events");
  await expect(page.getByText("No events yet. Add your first hackathon, talk or competition.")).toBeVisible();
  await page.getByRole("button", { name: "New event" }).click();
  await page.getByLabel("Title").fill("Hack Days 2026");
  await expect(page.getByLabel("Address")).toHaveValue("hack-days-2026");
  await page.getByLabel("Start date").fill("2026-05-10");
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page).toHaveURL(/#\/events\/hack-days-2026$/);
  const eventForm = page.locator("form.form");
  // D4.1: tabs with a count of what the site shows; empty parts are named.
  await expect(page.getByRole("tab", { name: /^Essentials/ }).locator(".tab-badge")).toHaveText("2/6");
  await expect(page.locator(".tab-note")).toContainText("Organizer, Place, Your role, Cover image");
  await eventForm.getByLabel("Place").fill("Stuttgart");
  await expect(page.getByRole("tab", { name: /^Essentials/ }).locator(".tab-badge")).toHaveText("3/6");
  await openTab("Story");
  await eventForm.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Outcome$/ }) }).getByLabel("Include").check();
  await eventForm.getByLabel("Result").fill("Finalist");
  await eventForm.getByLabel("Evidence").selectOption("verified");
  await eventForm.getByLabel("The challenge").fill("Make open data useful in a weekend.");
  await openTab("Links & related project");
  await eventForm.getByLabel("Related project").selectOption("synthgraph");
  await openTab("Moments");
  await expect(page.getByRole("tab", { name: /^Moments/ }).locator(".tab-badge")).toHaveText("0/1");
  await eventForm.getByRole("button", { name: "Add moment" }).click();
  const moment = eventForm.locator("details.list-item").last();
  await expect(moment.getByLabel("When")).toBeVisible();
  await moment.getByLabel("When").fill("Fri 18:00");
  await moment.getByLabel("Title").fill("Kickoff");
  await moment.getByLabel("What happened").fill("Teams formed around the city's data sets.");
  await expect(page.getByRole("tab", { name: /^Moments/ }).locator(".tab-badge")).toHaveText("1/1");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  const [eventPreview] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: /Preview this event/ }).click()]);
  await expect(eventPreview.locator(".detail-title")).toHaveText("Hack Days 2026");
  await expect(eventPreview.getByText("Kickoff").first()).toBeVisible();
  await eventPreview.close();

  await page.goto("/admin/#/projects/field-notes");
  await page.getByLabel("Backend engineering").check();
  await openTab("Story");
  await page.getByLabel("This project has a case study").check();
  const overview = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Overview$/ }) }).first();
  await overview.getByLabel("Include").check();
  await overview.getByLabel("Paragraphs").fill("A field notebook for engineers.");
  await openTab("Essentials");
  await page.getByRole("button", { name: "Add highlight" }).click();
  await page.getByLabel("Highlight 1", { exact: true }).fill("Shipped in a weekend");
  await page.getByLabel("Evidence for highlight 1").selectOption("prototype");
  await page.getByLabel("Discipline for highlight 1").selectOption("backend");
  // A cover image: the browser resizes it to WebP before upload; alt text is required to save.
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGM4kWIERww4OQBHKhBpqqu7qgAAAABJRU5ErkJggg==", "base64");
  await page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Cover image or video$/ }) }).locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "Cover.PNG", mimeType: "image/png", buffer: png });
  await expect(page.getByText(/Uploaded \(4 × 3/)).toBeVisible();
  await page.getByLabel("Alt text").fill("The notebook on a desk");
  await openTab("Architecture");
  const architecture = page.locator("fieldset.list", { has: page.locator("legend", { hasText: /^Layer chapters$/ }) });
  await architecture.getByRole("button", { name: "Add layer chapter" }).click();
  const layer = architecture.locator("details.list-item").last();
  await expect(layer.getByLabel("Short id")).toBeVisible();
  await layer.getByLabel("Short id").fill("backend");
  await layer.getByLabel("Name").fill("Backend");
  await layer.getByLabel("Heading").fill("Notes API");
  await layer.getByLabel("What it does").fill("Stores the notes.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();

  await page.goto("/admin/#/publish");
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const published = (await snapshot()).document;
  expect(published.events).toEqual([expect.objectContaining({ slug: "hack-days-2026", location: "Stuttgart", outcome: { text: "Finalist", evidence: "verified" }, project: "synthgraph", challenge: ["Make open data useful in a weekend."], moments: [{ when: "Fri 18:00", title: "Kickoff", text: "Teams formed around the city's data sets." }] })]);
  const notes = published.projects.find((project: { slug: string }) => project.slug === "field-notes").metadata;
  expect(notes.disciplines).toEqual(["backend"]);
  expect(notes.caseStudyContent).toEqual({ projectSlug: "field-notes", overview: { paragraphs: ["A field notebook for engineers."] } });
  expect(notes.highlights).toEqual([{ text: "Shipped in a weekend", evidence: "prototype", discipline: "backend" }]);
  expect(notes.layers).toEqual([{ id: "backend", name: "Backend", title: "Notes API", what: "Stores the notes." }]);
  expect(notes.media).toEqual(expect.objectContaining({ kind: "image", alt: "The notebook on a desk", width: 4, height: 3, asset: expect.objectContaining({ filename: expect.stringMatching(/^cover-[0-9a-f]{8}\.webp$/) }) }));

  const preview = await context.newPage();
  await preview.goto("/admin/preview.html");
  // Field log left home (owner review 2026-12-24): the event shows in the Work strip, behind its Events switch.
  await preview.waitForFunction(() => !!document.querySelector(".project-curve-block[data-ready]"));
  const events = preview.locator(".project-curve-source button", { hasText: "Events" });
  await events.evaluate((element) => {
    document.documentElement.classList.add("holds-measuring");
    element.scrollIntoView({ block: "center", behavior: "instant" });
    document.documentElement.classList.remove("holds-measuring");
  });
  await events.click();
  await expect(preview.locator('[data-kind="event"]', { hasText: "Hack Days 2026" }).first()).toBeAttached();
  await preview.close();
});

test("a dashboard opened before a deploy explains a missing code chunk and offers a reload (D0.1)", async () => {
  // A deploy replaces the build's chunks; an older tab then asks for a file that is gone.
  await page.route(/\/admin\/forms\/video\.ts/, (route) => route.fulfill({ status: 404, contentType: "text/html", body: "<!doctype html>" }));
  await page.goto("/admin/#/events/hack-days-2026");
  const cover = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Cover image$/ }) }).first();
  await cover.locator('input[type="file"][accept="video/*"]').setInputFiles({ name: "clip.webm", mimeType: "video/webm", buffer: Buffer.from("not a real video") });
  await expect(cover.getByRole("status")).toHaveText(/The dashboard was updated after you opened this page/);
  await expect(cover.getByRole("button", { name: "Reload dashboard" })).toBeVisible();
  await page.unrouteAll();
  // The offered reload is the way out: the page forgets the failed chunk (a browser keeps a failed module load for the
  // page's lifetime) and the same upload now reaches the video code, which reads the file and refuses it as not a video.
  await Promise.all([page.waitForEvent("load"), cover.getByRole("button", { name: "Reload dashboard" }).click()]);
  const reloaded = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Cover image$/ }) }).first();
  await reloaded.locator('input[type="file"][accept="video/*"]').setInputFiles({ name: "clip.webm", mimeType: "video/webm", buffer: Buffer.from("not a real video") });
  await expect(reloaded.getByRole("status")).toHaveText(/cannot play that video file/);
});

test("a video is compressed in this browser and uploaded straight to storage, never through the API", async () => {
  // Records a two-second clip in real time, then compresses it as it plays: more than the default 30 s on a CI runner.
  test.setTimeout(60_000);
  const puts: { url: string; type: string | null; body: Buffer }[] = [];
  await page.route(/^https:\/\/[0-9a-f]{32}\.r2\.cloudflarestorage\.com\//, async (route) => {
    const request = route.request();
    puts.push({ url: request.url(), type: request.headers()["content-type"] ?? null, body: request.postDataBuffer() ?? Buffer.alloc(0) });
    await route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: "" });
  });
  await page.route("https://media.e2e-owner.dev/**", (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto("/admin/#/events/hack-days-2026");
  // A two-second 640 × 360 test clip, recorded in the page (a stand-in for a phone video).
  const clip = await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 });
    const context = canvas.getContext("2d")!;
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: "video/webm" });
    const parts: Blob[] = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    recorder.start();
    const began = performance.now();
    await new Promise<void>((resolve) => {
      const draw = () => {
        const elapsed = performance.now() - began;
        context.fillStyle = `hsl(${(elapsed / 10) % 360} 60% 50%)`;
        context.fillRect(0, 0, 640, 360);
        context.fillStyle = "#fff";
        context.fillRect((elapsed / 5) % 600, 150, 40, 40);
        if (elapsed < 2000) requestAnimationFrame(draw); else resolve();
      };
      draw();
    });
    recorder.stop();
    await stopped;
    const bytes = new Uint8Array(await new Blob(parts, { type: "video/webm" }).arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  });
  const cover = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Cover image$/ }) }).first();
  await cover.getByLabel("Or a video").selectOption("preview");
  await cover.locator('input[type="file"][accept="video/*"]').setInputFiles({ name: "clip.webm", mimeType: "video/webm", buffer: Buffer.from(clip, "base64") });
  // Waiting on the status line itself: if the upload fails, the report shows the message the owner would see.
  await expect(cover.getByRole("status")).toHaveText(/^Uploaded [\d.]+ MB\. Add the alt text below\.$/, { timeout: 30_000 });
  await cover.getByLabel("Alt text").fill("Kickoff at the venue");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();

  // Two signed PUTs (poster and video), each to its content-addressed key; the API never saw the bytes.
  expect(puts).toHaveLength(2);
  const video = puts.find((put) => put.url.includes("/portfolio-media/video/"))!;
  const poster = puts.find((put) => put.url.includes("/portfolio-media/poster/"))!;
  expect(video.url).toMatch(/\/video\/[0-9a-f]{64}\.mp4\?.*X-Amz-Signature=[0-9a-f]{64}/);
  expect(video.type).toBe("video/mp4");
  expect(video.body.subarray(4, 8).toString("latin1")).toBe("ftyp"); // an MP4 file
  expect(poster.url).toMatch(/\/poster\/[0-9a-f]{64}\.webp\?/);
  expect(poster.type).toBe("image/webp");
  expect(poster.body.subarray(8, 12).toString("latin1")).toBe("WEBP");

  await page.goto("/admin/#/publish");
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const event = (await snapshot()).document.events.find((entry: { slug: string }) => entry.slug === "hack-days-2026");
  expect(event.media).toEqual({
    kind: "video", alt: "Kickoff at the venue", width: 640, height: 360,
    src: expect.stringMatching(/^https:\/\/media\.e2e-owner\.dev\/video\/[0-9a-f]{64}\.mp4$/),
    poster: expect.stringMatching(/^https:\/\/media\.e2e-owner\.dev\/poster\/[0-9a-f]{64}\.webp$/),
  });
  await page.unrouteAll();
});

test("saving visibility and links keeps unsaved edits; leaving with unsaved edits asks first", async () => {
  // The owner's recording: an image was uploaded and described, then the button at the bottom was used instead of
  // Save draft. That used to reload the form and silently drop the image.
  await page.goto("/admin/#/projects/eber-app");
  const cover = page.locator("fieldset.group", { has: page.locator("legend", { hasText: /^Cover image or video$/ }) });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEElEQVR4nGM4kWIERww4OQBHKhBpqqu7qgAAAABJRU5ErkJggg==", "base64");
  await cover.locator('input[type="file"][accept="image/*"]').setInputFiles({ name: "eber.png", mimeType: "image/png", buffer: png });
  await expect(cover.getByText(/Uploaded \(4 × 3/)).toBeVisible();
  await cover.getByLabel("Alt text").fill("The Eber booking screen");
  await openTab("Links & settings");
  await page.getByRole("button", { name: "Save visibility and links" }).click();
  await expect(page.getByText(/^Settings saved\./)).toBeVisible();
  await page.waitForLoadState("networkidle"); // any reload of the project has finished before the form is checked
  await openTab("Essentials");
  await expect(cover.locator("img.media-thumb")).toBeVisible();
  await expect(cover.getByLabel("Alt text")).toHaveValue("The Eber booking screen");
  await expect(page.getByText("Settings saved. Your other changes are not saved yet: use Save draft.")).toBeVisible();

  // Following a dashboard link with unsaved edits asks first; cancelling stays on the project.
  let asked = "";
  page.once("dialog", (dialog) => { asked = dialog.message(); void dialog.dismiss(); });
  await page.locator(".sidebar nav a", { hasText: "Events" }).click();
  expect(asked).toBe("You have unsaved changes. Leave without saving?");
  await expect(page).toHaveURL(/#\/projects\/eber-app$/);

  // Save draft stays reachable at the top of a long form, and the image is then saved.
  await expect(page.getByRole("button", { name: "Save draft" })).toBeInViewport();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.reload();
  await expect(cover.locator("img.media-thumb")).toBeVisible();
  await expect(cover.getByLabel("Alt text")).toHaveValue("The Eber booking screen");
});

test("preview renders the real site from drafts", async () => {
  const preview = await context.newPage();
  await preview.goto("/admin/preview.html");
  // Home shows projects as scenes since the makeover (M2.2); the titles are the scenes' titles.
  const scenes = [["synthgraph", "SynthGraph"], ["parkrabbit", "ParkRabbit"], ["eber-app", "Eber"], ["founderx", "FounderX"], ["field-notes", "Field Notes"]];
  // Events follow the products in the same strip (owner review 2026-12-24); count the product cards only.
  await expect(preview.locator('[data-kind="product"] .project-scene-title-text')).toHaveText(scenes.filter(([slug]) => shown(slug)).map(([, title]) => title), { ignoreCase: true });
  await preview.close();
});

test("tab badges count what the site shows, empty parts are named, and the project preview opens its case study (D3.3)", async () => {
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await page.locator(".row-title", { hasText: "SynthGraph" }).click();
  const essentials = page.getByRole("tab", { name: /^Essentials/ });
  const count = async () => Number((await essentials.locator(".tab-badge").innerText()).split("/")[0]);
  const before = await count();
  await page.getByLabel("Year").fill("");
  await expect.poll(count).toBe(before - 1);
  await expect(page.locator(".tab-note", { hasText: "Empty, so left off the site" })).toContainText("Year");
  await page.getByLabel("Year").fill("2026");
  await expect.poll(count).toBe(before);
  await expect(page.getByRole("tab", { name: /^Story/ }).locator(".tab-badge")).toHaveText(/^\d\/4$/);

  const [preview] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: /Preview this project/ }).click()]);
  await expect(preview).toHaveURL(/\/projects\/synthgraph$/);
  await expect(preview.locator(".detail-title")).toHaveText("SynthGraph");
  await preview.close();
});

test("every site section is a form: one field edited and saved per section, errors shown beside the field", async () => {
  test.setTimeout(120_000);
  const edits: [string, string, string][] = [
    ["person", "Location", "Stuttgart, Germany"], ["contact", "Availability", "Open to new work"], ["footer", "Footer line", "Built with care."],
    ["experience", "Role", "Software Engineer"], ["education", "Field of study", "Computer Science"], ["technologies", "Group name", "Languages"],
    ["disciplines", "One-line summary", "Clear interfaces that stay fast."], ["engineeringPrinciples", "Tab label", "Feature work"], ["services", "Title", "Product engineering"],
    ["about", "Interests heading", "Interests"], ["sections", "Note", "Selected work."], ["pages", "Intro", "Everything I have shipped."],
    ["navigation", "Name for screen readers", "Main navigation"], ["hero", "Text", "Scroll"], ["labels", "Project cta", "Open case study"],
    ["projectDetail", "Active part label", "Selected"], ["results", "Value", "25%"],
  ];
  for (const [key, label, value] of edits) {
    await page.goto(`/admin/#/site/${key}`);
    const field = page.locator("form.form").getByLabel(label, { exact: true }).first();
    await field.fill(value, { timeout: 5_000 }).catch((error) => { throw new Error(`${key}: ${error.message.split("\n")[0]}`); });
    if (key === "results") {
      await page.getByLabel("Source type").first().selectOption("experience");
      await page.getByLabel("Role").first().selectOption("letstream");
    }
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft saved."), key).toBeVisible();
  }
  await page.goto("/admin/#/site/technologies");
  const typescript = page.locator('details.list-item:has(> summary:text-is("TypeScript"))');
  await typescript.getByLabel("Depth", { exact: true }).selectOption("daily");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.goto("/admin/#/site/technologies");
  const savedTypescript = page.locator('details.list-item:has(> summary:text-is("TypeScript"))');
  await expect(savedTypescript.getByLabel("Depth", { exact: true })).toHaveValue("daily");
  // Stack matrix notes (2026-12-16): how a tool was used in a place; kept when the selection of places changes.
  const note = savedTypescript.getByPlaceholder(/Typed API contracts/).first();
  await note.fill("Typed contracts shared by the UI and the API");
  await savedTypescript.getByRole("checkbox").last().check();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.goto("/admin/#/site/technologies");
  const notedTypescript = page.locator('details.list-item:has(> summary:text-is("TypeScript"))');
  await expect(notedTypescript.getByPlaceholder(/Typed API contracts/).first()).toHaveValue("Typed contracts shared by the UI and the API");
  // The CV: no link → a link, with its text.
  await page.goto("/admin/#/site/resume");
  await page.getByLabel("A link").check();
  await page.getByLabel("Link text").fill("Download CV");
  await page.getByLabel("Link", { exact: true }).fill("https://cv.example-owner.dev/cv.pdf");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  // A bad date is reported next to its field and blocks saving until fixed.
  await page.goto("/admin/#/site/experience");
  const start = page.locator("form.form").getByLabel("Start", { exact: true }).first();
  const original = await start.inputValue();
  await start.fill("2024-13");
  await expect(start).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator(".field-error").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Save draft" })).toBeDisabled();
  await start.fill(original);
  await expect(page.getByRole("button", { name: "Save draft" })).toBeEnabled();
  expect((await snapshot()).document.person.location).not.toBe("Stuttgart, Germany");

  // D5.1–D5.3: grouped like the website, each section says where it shows, no JSON box by default, and fields the
  // site does not show are folded away but still editable.
  await page.goto("/admin/#/site");
  await expect(page.locator("h2.subhead")).toHaveText(["Home hero", "Projects and case studies", "Experience", "Stack", "Engineering principles", "Education", "Services", "Contact", "Footer", "Across the site", "Not shown on the current site"]);
  await expect(page.locator('a.row-title[href="#/site/footer"] small')).toHaveText(/^Shown on: the footer/);
  await page.goto("/admin/#/site/projectDetail");
  await expect(page.locator("textarea.code")).toBeHidden();
  await page.locator("summary", { hasText: "Not shown on the current site" }).click();
  await page.locator("form.form").getByLabel("Summary", { exact: true }).fill("Details live in the repository.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.goto("/admin/#/site/hero");
  await expect(page.getByLabel("Type")).toHaveValue("nodes");
  await page.getByLabel("Type").selectOption("pipeline");
  await page.getByLabel("Step labels").fill("Ingest\nTrace\nReport");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
});

test("design and pages: change a colour, reorder and hide a section, preview shows it, publish succeeds", async () => {
  await page.goto("/admin/#/design");
  const ink = page.getByLabel("ink", { exact: true });
  await ink.fill("red; background:url(x)");
  await expect(ink).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Save draft" })).toBeDisabled();
  await ink.fill("#222222");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();

  await page.goto("/admin/#/pages");
  await page.locator(".row-title", { hasText: "Home" }).click();
  await page.getByRole("button", { name: "Move up: Experience" }).click();
  // Services left home with DS2 (How I engineer, 2026-12-24); About is a section home still has.
  await page.locator(".page-sections li", { hasText: "About" }).getByLabel("Shown").uncheck();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();

  const preview = await context.newPage();
  await preview.goto("/admin/preview.html");
  await expect(preview.locator("main > section").first()).toBeAttached();
  expect(await preview.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-ink").trim())).toBe("#222222");
  const order = await preview.locator("main > section[id]").evaluateAll((sections) => sections.map((section) => section.id));
  expect(order.indexOf("experience")).toBeLessThan(order.indexOf("work"));
  expect(order).not.toContain("about");
  await preview.close();

  await page.goto("/admin/#/publish");
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const { presentation } = await snapshot();
  expect(presentation.theme.color.ink).toBe("#222222");
  const home = presentation.pages.home.children.map((node: { id: string; hidden?: boolean }) => node.id);
  expect(home.indexOf("experience")).toBeLessThan(home.indexOf("work"));
  expect(presentation.pages.home.children.find((node: { id: string }) => node.id === "about").hidden).toBe(true);
});

test("delete asks in the page, explains a refusal, offers Hide instead; events delete the same way (D0.2)", async () => {
  await page.goto("/admin/#/projects/parkrabbit");
  await openTab("Links & settings");
  await page.getByRole("button", { name: "Delete project" }).click();
  const dialog = page.getByRole("dialog", { name: /Delete “ParkRabbit”\?/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Delete project" }).click();
  await expect(dialog.getByRole("alert")).toContainText("point at this project");
  await expect(dialog.getByRole("alert")).toContainText("hide the project instead");
  await dialog.getByRole("button", { name: "Hide instead" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/^Hidden\. It leaves the site at the next publish/)).toBeVisible();
  await expect(page.getByLabel("Shown on site")).not.toBeChecked();

  await page.goto("/admin/#/events/hack-days-2026");
  await openTab("Links & related project");
  await page.getByRole("button", { name: "Delete event" }).click();
  const eventDialog = page.getByRole("dialog");
  await page.keyboard.press("Escape");
  await expect(eventDialog).toBeHidden();
  await page.getByRole("button", { name: "Delete event" }).click();
  await eventDialog.getByRole("button", { name: "Delete event" }).click();
  await expect(page).toHaveURL(/#\/events$/);
  expect((await page.request.get("/api/admin/events/hack-days-2026")).status()).toBe(404);
});

test("Account → Agent tokens: create (shown once, with the Claude Code command), list, revoke (D1.1)", async () => {
  await page.goto("/admin/#/account");
  await expect(page.getByText("No agent tokens yet.")).toBeVisible();
  await page.getByLabel("New agent token").fill("Claude Code laptop");
  await page.getByRole("button", { name: "Create token" }).click();
  const secret = await page.getByLabel("Token", { exact: true }).inputValue();
  expect(secret).toMatch(/^pat_[A-Za-z0-9_-]{43}$/);
  await expect(page.getByLabel("Connect Claude Code (run in a terminal)")).toHaveValue(new RegExp(`^claude mcp add --transport http portfolio .*/api/mcp --header "Authorization: Bearer ${secret}"$`));
  const row = page.locator("tr", { hasText: "Claude Code laptop" });
  await expect(row).toContainText("Read content, Save drafts");
  await expect(row).toContainText("Never");
  const ping = () => page.request.post("/api/mcp", { headers: { authorization: `Bearer ${secret}`, origin: "" }, data: { jsonrpc: "2.0", id: 1, method: "ping" } });
  expect((await ping()).status()).toBe(200);
  await page.getByRole("button", { name: "Done, hide it" }).click();
  await expect(page.getByLabel("Token", { exact: true })).toHaveCount(0);
  await row.getByRole("button", { name: "Revoke" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke token" }).click();
  await expect(page.getByText("No agent tokens yet.")).toBeVisible();
  expect((await ping()).status()).toBe(401);
});

test("an agent's draft is badged, reviewed part by part, one part discarded, and publish shows the rest (D2.1, D2.2)", async () => {
  // The agent: a token from Account, then MCP calls as Claude Code would make them.
  await page.goto("/admin/#/account");
  await page.getByLabel("New agent token").fill("Reviewer bot");
  await page.getByRole("button", { name: "Create token" }).click();
  const secret = await page.getByLabel("Token", { exact: true }).inputValue();
  await page.getByRole("button", { name: "Done, hide it" }).click();
  const mcp = async (name: string, args: Record<string, unknown>) => {
    const response = await page.request.post("/api/mcp", { headers: { authorization: `Bearer ${secret}`, origin: "" }, data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } } });
    const result = (await response.json()).result;
    expect(result.isError, result.content[0].text).toBeFalsy();
    return JSON.parse(result.content[0].text);
  };
  const project = await mcp("get_project", { slug: "synthgraph" });
  const before = project.published;
  await mcp("save_project_draft", {
    slug: "synthgraph", version: project.version, summary: "Sharper summary and outcome from the README.", sources: [{ file: "README.md", commit: "0123abcd" }],
    metadata: { ...(project.draft ?? before), summary: "Agent summary from the README.", outcome: "Agent outcome nobody checked." },
  });

  await page.goto("/admin/#/projects");
  await expect(page.locator("a.row-title", { hasText: "SynthGraph" }).locator(".agent-badge")).toHaveText(/^Draft by agent “Reviewer bot” · (just now|\d+ min ago)/);
  await page.locator(".row-title", { hasText: "SynthGraph" }).click();
  const review = page.locator("section.review");
  await expect(review.getByRole("heading", { level: 2 })).toHaveText(/Review the agent's draft \(2 parts changed\)/);
  await expect(review).toContainText("Sharper summary and outcome from the README.");
  await review.getByText("Sources the agent read (1)").click();
  await expect(review.locator(".review-sources")).toContainText("README.md at 0123abcd");
  const outcome = review.locator(".review-part", { has: page.getByRole("heading", { name: "Outcome" }) });
  await expect(outcome.locator("ins")).toHaveText("Agent outcome nobody checked.");
  await expect(outcome.locator("del")).toHaveText(String(before.outcome));
  await review.locator(".review-part", { has: page.getByRole("heading", { name: "Summary" }) }).getByRole("button", { name: "Keep" }).click();
  await outcome.getByRole("button", { name: "Discard this part: Outcome" }).click();
  await expect(review.getByRole("heading", { level: 2 })).toHaveText(/\(1 part changed\)/);
  await expect(page.getByLabel("Outcome")).toHaveValue(String(before.outcome));
  await expect(review.getByRole("button", { name: "Done reviewing" })).toBeDisabled();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await review.getByRole("button", { name: "Done reviewing" }).click();
  await expect(review).toHaveCount(0);
  await page.goto("/admin/#/projects");
  await expect(page.locator("a.row-title", { hasText: "SynthGraph" }).locator(".agent-badge")).toHaveCount(0);

  await page.goto("/admin/#/publish");
  await page.getByRole("button", { name: "Publish site" }).click();
  await expect(page.getByText(/Published\. The site rebuilds/)).toBeVisible();
  const synth = (await snapshot()).document.projects.find((entry: { slug: string }) => entry.slug === "synthgraph").metadata;
  expect(synth.summary).toBe("Agent summary from the README.");
  expect(synth.outcome).toBe(before.outcome);
  expect(JSON.stringify(await snapshot())).not.toContain("0123abcd");
});

test("unsaved typing survives a reload and is offered back; saving clears it (D6.1)", async () => {
  await page.goto("/admin/#/projects/eber-app");
  const summary = page.getByLabel("Summary");
  const original = await summary.inputValue();
  await summary.fill("Typed, then the tab reloaded.");
  await page.waitForTimeout(500);   // the copy is written 300 ms after the last keystroke
  page.once("dialog", (dialog) => void dialog.accept());   // the "leave with unsaved changes?" prompt
  await page.reload();
  await expect(summary).toHaveValue(original);
  const offer = page.locator(".restore");
  await expect(offer).toContainText("that were never saved");
  await offer.getByRole("button", { name: "Restore my edits" }).click();
  await expect(summary).toHaveValue("Typed, then the tab reloaded.");
  await expect(offer).toHaveCount(0);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.")).toBeVisible();
  await page.reload();
  await expect(summary).toHaveValue("Typed, then the tab reloaded.");
  await expect(offer).toHaveCount(0);

  // A site section: discarding the offer forgets it.
  await page.goto("/admin/#/site/footer");
  const footer = page.locator("form.form").getByLabel("Footer line");
  const line = await footer.inputValue();
  await footer.fill("Lost and found.");
  await page.waitForTimeout(500);
  page.once("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await page.locator(".restore").getByRole("button", { name: "Discard them" }).click();
  await expect(footer).toHaveValue(line);
  await page.reload();
  await expect(page.locator(".restore")).toHaveCount(0);
});

test("signing out ends the session; the passkey signs back in", async () => {
  await authPage.goto("/admin/#/account");
  await expect(authPage.getByText("E2E laptop")).toBeVisible();
  await authPage.getByRole("button", { name: "Sign out" }).click();
  await expect(authPage.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  expect((await (await authPage.request.get("/api/admin/overview")).status())).toBe(401);
  await authPage.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(authPage.locator(".sidebar")).toBeVisible();
});
