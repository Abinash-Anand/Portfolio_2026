import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { validateGeneratedPortfolio } from "../../../src/app/application/portfolioContract.ts";
import { createPortfolioRepository } from "../../../src/app/application/portfolioRepository.ts";
import { PublishService } from "../src/publish/publish.service.ts";
import { Browser, signedIn, startTestApp, type TestApp, type SentEmail } from "./helpers.ts";

// The repository root is the nearest ancestor with pnpm-workspace.yaml (works from the compiled dist/ tree too).
let repoRoot = fileURLToPath(new URL(".", import.meta.url));
while (!existsSync(resolve(repoRoot, "pnpm-workspace.yaml"))) repoRoot = resolve(repoRoot, "..");
const realDocument = JSON.parse(readFileSync(resolve(repoRoot, "portfolio.json"), "utf8"));
const normalized = (document: unknown) => JSON.parse(JSON.stringify(createPortfolioRepository(document).getPortfolio()));

let server: TestApp & { sent: SentEmail[] };
let owner: Browser;
const hookCalls: number[] = [];
let hookStatus = 200;
const build = (headers: Record<string, string> = {}) => new Browser(server.url).request("GET", "/public/snapshot", undefined, { authorization: `Bearer ${"b".repeat(40)}`, ...headers });

before(async () => {
  server = await startTestApp({ VERCEL_DEPLOY_HOOK_URL: "https://deploy-hook.test/hook" }, { throttle: false });
  server.app.get(PublishService).request = (async () => { hookCalls.push(Date.now()); return new Response(null, { status: hookStatus }); }) as typeof fetch;
  owner = await signedIn(server);
});
after(async () => { await server.close(); });

test("every admin route needs a session, and writes need CSRF", async () => {
  assert.equal((await new Browser(server.url).request("GET", "/admin/overview")).status, 401);
  assert.equal((await owner.request("POST", "/admin/publish", undefined, { "x-csrf-token": "forged" })).status, 403);
  assert.equal((await build({ authorization: "Bearer wrong" })).status, 401, "the build token is required for the snapshot");
  assert.equal((await build()).status, 404, "nothing published yet");
});

test("importing portfolio.json and publishing yields a snapshot that renders exactly like the file", async () => {
  const imported = await owner.request("POST", "/admin/import", realDocument);
  assert.equal(imported.status, 200, JSON.stringify(imported.body));
  assert.deepEqual(imported.body, { sections: 18, projects: 4, events: 0 });
  assert.equal((await owner.request("POST", "/admin/import", realDocument)).status, 409, "no accidental overwrite");
  const published = await owner.request("POST", "/admin/publish");
  assert.equal(published.status, 200, JSON.stringify(published.body));
  assert.equal(published.body.state, "triggered");
  assert.equal(hookCalls.length, 1);
  const snapshot = await build();
  assert.equal(snapshot.status, 200);
  const { document } = validateGeneratedPortfolio(snapshot.body);
  assert.equal(snapshot.body.source.mode, "api");
  assert.equal(snapshot.headers.get("etag"), `"${snapshot.body.source.hash}"`);
  assert.deepEqual(normalized(document), normalized(realDocument), "same site as portfolio.json");
  assert.equal((await build({ "if-none-match": `"${snapshot.body.source.hash}"` })).status, 304);
  assert.deepEqual(normalized((await owner.request("GET", "/admin/export")).body), normalized(realDocument), "export round-trips");
  const overview = await owner.request("GET", "/admin/overview");
  assert.deepEqual(overview.body.experiences.map((entry: { id: string }) => entry.id), ["hft-stuttgart", "letstream", "elluminati-ventures"]);
});

test("drafts are private until publish; invalid content is refused with the field path", async () => {
  const before = (await build()).body.source.hash;
  const created = await owner.request("POST", "/admin/projects", { slug: "new-product", title: "New Product" });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal((await owner.request("POST", "/admin/projects", { slug: "new-product", title: "x" })).status, 409);
  assert.equal((await owner.request("POST", "/admin/projects", { slug: "Bad Slug", title: "x" })).status, 400);
  const invalid = await owner.request("PUT", "/admin/projects/new-product/draft", { metadata: { title: "New Product", narrative: { problem: 7 } } }, { "if-match": "1" });
  assert.equal(invalid.status, 400);
  assert.match(invalid.body.detail, /narrative/);
  const saved = await owner.request("PUT", "/admin/projects/new-product/draft", { metadata: { title: "New Product", summary: "A new thing.", year: "2026" } }, { "if-match": "1" });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal((await owner.request("PUT", "/admin/projects/new-product/draft", { metadata: { title: "Stale" } }, { "if-match": "1" })).status, 409, "stale editor tab");
  let preview = (await owner.request("GET", "/admin/preview")).body;
  assert.ok(!preview.document.projects.some((project: { slug: string }) => project.slug === "new-product"), "hidden until made visible");
  assert.equal((await owner.request("PATCH", "/admin/projects/new-product", { visible: true, liveUrl: "https://example-live.dev" })).status, 200);
  preview = (await owner.request("GET", "/admin/preview")).body;
  assert.equal(preview.error, null);
  assert.equal(preview.document.projects.at(-1).slug, "new-product");
  assert.equal((await build()).body.source.hash, before, "the build still gets the old published snapshot");
  assert.ok((await owner.request("GET", "/admin/overview")).body.pendingChanges >= 2);

  const badSection = await owner.request("PUT", "/admin/sections/contact", { content: { ...realDocument.contact, email: "not-an-email" } });
  assert.equal(badSection.status, 400);
  const invalidResults = await owner.request("PUT", "/admin/sections/results", { content: [{ value: "1", label: "test", source: { kind: "project", id: "missing-project" } }] });
  assert.equal(invalidResults.status, 400);
  assert.match(invalidResults.body.detail, /results\[0\].source.id.*unknown project/);
  const draftResults = [...realDocument.results, { value: "Fixture", label: "test result", source: { kind: "experience", id: "letstream" } }];
  assert.equal((await owner.request("PUT", "/admin/sections/results", { content: draftResults })).status, 200);
  assert.equal((await owner.request("GET", "/admin/preview")).body.document.results.length, draftResults.length);
  const footer = { ...realDocument.footer, statement: "Built with care." };
  assert.equal((await owner.request("PUT", "/admin/sections/footer", { content: footer })).status, 200);

  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const after = (await build()).body;
  assert.notEqual(after.source.hash, before);
  const portfolio = createPortfolioRepository(after.document).getPortfolio();
  // Hidden projects (metadata.hidden in portfolio.json) are left out of the site.
  const shown = (slug: string) => !realDocument.projects.find((project: { slug: string }) => project.slug === slug)?.metadata.hidden;
  assert.deepEqual(portfolio.projects.map((project) => project.metadata.slug), ["synthgraph", "parkrabbit", "eber-app", "founderx", "new-product"].filter(shown));
  assert.equal(portfolio.footer.statement, "Built with care.");
  assert.equal(portfolio.projects.at(-1)!.metadata.liveUrl, "https://example-live.dev");
  assert.equal((await owner.request("GET", "/admin/overview")).body.pendingChanges, 0);
});

test("reordering, hiding and deleting projects reach the site on the next publish", async () => {
  const order = ["new-product", "synthgraph", "parkrabbit", "eber-app", "founderx"];
  assert.equal((await owner.request("PUT", "/admin/projects-order", { slugs: order.slice(1) })).status, 400, "must list every project");
  assert.equal((await owner.request("PUT", "/admin/projects-order", { slugs: order })).status, 200);
  assert.equal((await owner.request("PATCH", "/admin/projects/founderx", { visible: false })).status, 200);
  const results = (await owner.request("GET", "/admin/sections/results")).body.published as { source: { kind: string; id: string } }[];
  // Hiding is the safe alternative to deleting: results that point at a hidden project are left off the site instead
  // of blocking the publish, and the results section stays editable; an unknown project is still refused.
  assert.equal((await owner.request("PATCH", "/admin/projects/parkrabbit", { visible: false })).status, 200);
  const hidden = await owner.request("GET", "/admin/preview");
  assert.equal(hidden.body.error, null, hidden.body.error);
  assert.ok(!hidden.body.document.results.some((result: { source: { id: string } }) => result.source.id === "parkrabbit"));
  assert.equal((await owner.request("PUT", "/admin/sections/results", { content: results })).status, 200, "results naming a hidden project can be saved");
  const unknown = await owner.request("PUT", "/admin/sections/results", { content: [...results, { value: "1", label: "x", source: { kind: "project", id: "no-such-project" } }] });
  assert.equal(unknown.status, 400);
  assert.match(unknown.body.detail, /results\[\d+\]\.source\.id: unknown project no-such-project/);
  assert.equal((await owner.request("PATCH", "/admin/projects/parkrabbit", { visible: true })).status, 200);
  const refused = await owner.request("DELETE", "/admin/projects/parkrabbit");
  assert.equal(refused.status, 409, "a project that results point at is not deleted");
  assert.match(refused.body.detail, /^2 results point at this project: .*“500\+ concurrent state updates”.*Site content → Results.*hide the project instead/);
  assert.equal((await owner.request("GET", "/admin/projects/parkrabbit")).status, 200, "still there");
  assert.equal((await owner.request("PUT", "/admin/sections/results", { content: results.filter((item) => item.source.id !== "parkrabbit") })).status, 200, "remove references before deleting their source");
  assert.equal((await owner.request("DELETE", "/admin/projects/parkrabbit")).status, 200);
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const slugs = createPortfolioRepository((await build()).body.document).getPortfolio().projects.map((project) => project.metadata.slug);
  assert.deepEqual(slugs, ["new-product", "synthgraph", "eber-app"]);
});

test("a failing deploy hook keeps content published and can be retried", async () => {
  hookStatus = 500;
  hookCalls.length = 0;
  const job = await owner.request("POST", "/admin/publish");
  assert.equal(job.body.state, "failed");
  assert.match(job.body.error, /deploy hook responded 500; content is published/);
  assert.equal(hookCalls.length, 3, "three attempts");
  hookStatus = 200;
  const retried = await owner.request("POST", "/admin/publish/redeploy");
  assert.equal(retried.body.state, "triggered");
  assert.equal((await owner.request("GET", "/admin/publish")).body[0].id, job.body.id);
});

test("revisions record who changed what", async () => {
  const history = (await owner.request("GET", "/admin/revisions?entity=project&key=new-product")).body;
  assert.ok(history.some((entry: { action: string }) => entry.action === "create"));
  assert.ok(history.some((entry: { action: string }) => entry.action === "update"));
});

test("content model v2: older (schemaVersion 2) exports import, and stored v2 sections are upgraded by migration 0003", async () => {
  const { DatedContent1764892800000 } = await import("../src/database/migrations/0003-dated-content.ts");
  const { formatPeriod } = await import("../../../src/app/application/periods.ts");
  const labels = { present: realDocument.labels.present, months: realDocument.labels.months };
  const v2 = {
    ...realDocument, schemaVersion: 2,
    experience: realDocument.experience.map(({ start, end, technologies, ...rest }: any) => ({ ...rest, period: formatPeriod(start, end, labels), tech: technologies.join(" · ") })),
    education: realDocument.education.map(({ start, end, endIsExpected, ...rest }: any) => ({ ...rest, yearStart: start, yearEnd: end })),
    labels: (({ present, months, ...rest }: any) => rest)(realDocument.labels),
  };
  const imported = await owner.request("POST", "/admin/import?replace=true", v2);
  assert.equal(imported.status, 200, JSON.stringify(imported.body));
  const preview = await owner.request("GET", "/admin/preview");
  assert.deepEqual(preview.body.document.experience.map((entry: any) => [entry.start, entry.end]), realDocument.experience.map((entry: any) => [entry.start, entry.end]));

  // Simulate a database written before the migration: put the v2 shapes back into the stored sections, then migrate.
  const { DATA_SOURCE } = await import("../src/common/tokens.ts");
  const db = server.app.get(DATA_SOURCE) as import("typeorm").DataSource;
  await db.query(`update site_sections set content = $1 where key = 'experience'`, [JSON.stringify(v2.experience)]);
  await db.query(`update site_sections set content = $1 where key = 'education'`, [JSON.stringify(v2.education)]);
  await db.query(`update site_sections set content = $1 where key = 'labels'`, [JSON.stringify(v2.labels)]);
  const runner = db.createQueryRunner();
  try { await new DatedContent1764892800000().up(runner); } finally { await runner.release(); }
  const [experience] = await db.query(`select content from site_sections where key = 'experience' and status = 'published'`);
  const [education] = await db.query(`select content from site_sections where key = 'education' and status = 'published'`);
  const [stored] = await db.query(`select content from site_sections where key = 'labels' and status = 'published'`);
  assert.deepEqual(experience.content, realDocument.experience);
  assert.deepEqual(education.content.map((chapter: any) => [chapter.start, chapter.end]), realDocument.education.map((chapter: any) => [chapter.start, chapter.end]));
  assert.deepEqual([stored.content.present, stored.content.months], [labels.present, labels.months]);
});

test("content model v2 part 2: migration 0004 adds disciplines, project references, evidence labels and project tags", async () => {
  const { Disciplines1764979200000 } = await import("../src/database/migrations/0004-disciplines.ts");
  const { DATA_SOURCE } = await import("../src/common/tokens.ts");
  const db = server.app.get(DATA_SOURCE) as import("typeorm").DataSource;
  const titles = Object.fromEntries(realDocument.projects.map((project: any) => [project.slug, project.metadata.title]));
  const textStack = realDocument.technologies.map((group: any) => ({ ...group, items: group.items.map((item: any) => ({ ...item, usedIn: item.usedIn.map((use: any) => use.project ? titles[use.project] : use.label).join(" · ") })) }));
  const { evidence, ...oldLabels } = realDocument.labels;
  await db.query(`update site_sections set content = $1 where key = 'technologies'`, [JSON.stringify(textStack)]);
  await db.query(`update site_sections set content = $1 where key = 'labels'`, [JSON.stringify(oldLabels)]);
  await db.query(`delete from site_sections where key = 'disciplines'`);
  await db.query(`update project_versions set metadata = metadata - 'disciplines'`);
  const runner = db.createQueryRunner();
  try { await new Disciplines1764979200000().up(runner); } finally { await runner.release(); }
  const section = async (key: string) => (await db.query(`select content from site_sections where key = $1 and status = 'published'`, [key]))[0]?.content;
  assert.deepEqual(await section("technologies"), realDocument.technologies);
  assert.deepEqual((await section("labels")).evidence, evidence);
  assert.deepEqual(await section("disciplines"), realDocument.disciplines);
  const tags = await db.query(`select p.slug, v.metadata->'disciplines' as tags from projects p join project_versions v on v.project_id = p.id and v.status = 'published' order by p.slug`);
  for (const row of tags) assert.deepEqual(row.tags, realDocument.projects.find((project: any) => project.slug === row.slug).metadata.disciplines, row.slug);
  assert.equal((await owner.request("GET", "/admin/preview")).status, 200, "the migrated content composes and validates");
});

test("migration 0011 adds the case-study and event labels to stored labels, keeping edited values", async () => {
  const { CaseStudyLabels1765584000000 } = await import("../src/database/migrations/0011-case-study-labels.ts");
  const { DATA_SOURCE } = await import("../src/common/tokens.ts");
  const db = server.app.get(DATA_SOURCE) as import("typeorm").DataSource;
  const { caseStudy, event, ...older } = realDocument.labels;
  await db.query(`update site_sections set content = $1 where key = 'labels'`, [JSON.stringify({ ...older, caseStudy: { contents: "On this page" } })]);
  const runner = db.createQueryRunner();
  try { await new CaseStudyLabels1765584000000().up(runner); } finally { await runner.release(); }
  const labels = (await db.query(`select content from site_sections where key = 'labels' and status = 'published'`))[0].content;
  assert.equal(labels.caseStudy.contents, "On this page", "an edited label is kept");
  assert.equal(labels.caseStudy.architecture, caseStudy.architecture);
  assert.deepEqual(labels.event, event);
  assert.equal((await owner.request("GET", "/admin/preview")).status, 200, "the migrated content composes and validates");
});

test("a stored theme gets tokens added to config/theme.json after it was saved; its own values win", async () => {
  const { withDefaults } = await import("../src/content/documents.service.ts");
  const defaults = { color: { ink: "#111", paper: "#fff" }, text: { "11": "11px", "hero-index": "clamp(34px,6.3vw,92px)" }, list: [1, 2] };
  const stored = { color: { ink: "#121212" }, text: { "11": "12px" }, list: [3] };
  assert.deepEqual(withDefaults(defaults, stored), { color: { ink: "#121212", paper: "#fff" }, text: { "11": "12px", "hero-index": "clamp(34px,6.3vw,92px)" }, list: [3] });
});

test("migration 0014 puts back the original 'Work' that 0013 renamed, keeping other wording", async () => {
  const { WorkName1765843200000 } = await import("../src/database/migrations/0014-work-name.ts");
  const { DATA_SOURCE } = await import("../src/common/tokens.ts");
  const db = server.app.get(DATA_SOURCE) as import("typeorm").DataSource;
  const navigation = { ...realDocument.navigation, links: realDocument.navigation.links.map((link: any) => (link.section === "work" ? { ...link, label: "Projects" } : link)) };
  await db.query(`update site_sections set content = $1 where key = 'navigation'`, [JSON.stringify(navigation)]);
  await db.query(`update site_sections set content = $1 where key = 'pages' and status = 'published'`, [JSON.stringify({ ...realDocument.pages, projects: { ...realDocument.pages.projects, eyebrow: "Projects" } })]);
  await db.query(`update site_sections set content = $1 where key = 'pages' and status <> 'published'`, [JSON.stringify({ ...realDocument.pages, projects: { ...realDocument.pages.projects, eyebrow: "Selected builds" } })]);
  const runner = db.createQueryRunner();
  try { await new WorkName1765843200000().up(runner); } finally { await runner.release(); }
  for (const row of await db.query(`select content from site_sections where key = 'navigation'`)) assert.equal(row.content.links.find((link: any) => link.section === "work").label, "Work");
  assert.equal((await db.query(`select content from site_sections where key = 'pages' and status = 'published'`))[0].content.projects.eyebrow, "Work");
  for (const row of await db.query(`select content from site_sections where key = 'pages' and status <> 'published'`)) assert.equal(row.content.projects.eyebrow, "Selected builds", "owner wording is kept");
  assert.equal((await owner.request("GET", "/admin/preview")).status, 200, "the migrated content composes and validates");
});

test("events: drafts are private until publish, are validated with the whole site, and deletions reach the site on the next publish", async () => {
  const hackathon = { slug: "spring-hack", kind: "hackathon", title: "Spring Hack", location: "Stuttgart", start: "2026-04-10", end: "2026-04-12", built: "A parking map.", outcome: { text: "2nd place", evidence: "verified" }, links: [], project: "synthgraph", disciplines: ["backend"] };
  assert.equal((await owner.request("POST", "/admin/events", { ...hackathon, start: "2026-02-30" })).status, 400, "not a real date");
  assert.equal((await owner.request("POST", "/admin/events", { ...hackathon, disciplines: ["astrology"] })).status, 400, "unknown discipline");
  assert.equal((await owner.request("POST", "/admin/events", { ...hackathon, end: "2026-04-01" })).status, 400, "ends before it starts");
  const created = await owner.request("POST", "/admin/events", hackathon);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal((await owner.request("POST", "/admin/events", hackathon)).status, 409, "slugs are unique");
  assert.ok(!(await build()).body.document.events.some((event: any) => event.slug === "spring-hack"), "a draft is not published");
  const talk = { slug: "meetup-talk", kind: "talk", title: "Meetup", start: "2026-06-01", links: [{ label: "Slides", href: "https://example.invalid/slides" }] };
  assert.equal((await owner.request("POST", "/admin/events", talk)).status, 201);
  const loaded = await owner.request("GET", "/admin/events/spring-hack");
  assert.equal((await owner.request("PUT", "/admin/events/spring-hack/draft", { content: { ...hackathon, title: "Spring Hack 2026" } }, { "if-match": String(loaded.body.version + 5) })).status, 409, "stale version refused");
  assert.equal((await owner.request("PUT", "/admin/events/spring-hack/draft", { content: { ...hackathon, title: "Spring Hack 2026" } }, { "if-match": String(loaded.body.version) })).status, 200);
  assert.equal((await owner.request("PUT", "/admin/events/spring-hack/draft", { content: { ...hackathon, slug: "renamed" } })).status, 400, "the slug cannot change");
  const overview = await owner.request("GET", "/admin/overview");
  assert.deepEqual(overview.body.events.map((event: any) => event.slug), ["meetup-talk", "spring-hack"], "newest first");
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const published = (await build()).body.document.events;
  assert.deepEqual(published.map((event: any) => [event.slug, event.title]), [["meetup-talk", "Meetup"], ["spring-hack", "Spring Hack 2026"]]);
  assert.equal(validateGeneratedPortfolio((await build()).body).document.events.length, 2, "the build accepts the snapshot");
  assert.equal((await owner.request("DELETE", "/admin/events/meetup-talk")).status, 200);
  assert.ok((await build()).body.document.events.some((event: any) => event.slug === "meetup-talk"), "still live until the next publish");
  assert.ok((await owner.request("GET", "/admin/overview")).body.pendingChanges >= 1, "a deletion counts as a pending change");
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  assert.deepEqual((await build()).body.document.events.map((event: any) => event.slug), ["spring-hack"]);
});

test("image upload: WebP by signature, named by content, served to the build only once a publish shows it", async () => {
  const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.from([20, 0, 0, 0]), Buffer.from("WEBPVP8L"), Buffer.alloc(12, 1)]);
  const upload = (bytes: Uint8Array, type = "image/webp") => owner.request("POST", "/admin/assets", bytes, { "content-type": type, "x-filename": encodeURIComponent("Team Photo.HEIC") });
  assert.equal((await upload(Buffer.from("RIFF....AVI LIST"))).status, 415, "a RIFF file that is not WebP is refused");
  const uploaded = await upload(webp);
  assert.equal(uploaded.status, 201, JSON.stringify(uploaded.body));
  assert.match(uploaded.body.filename, /^team-photo-[0-9a-f]{8}\.webp$/);
  const file = await owner.request("GET", `/admin/assets/${uploaded.body.id}/file`);
  assert.equal(file.status, 200);
  const download = () => fetch(`${server.url}/public/assets/${uploaded.body.id}`, { headers: { authorization: `Bearer ${"b".repeat(40)}` } });
  assert.equal((await download()).status, 404, "not shown by a publish yet");
  const project = await owner.request("GET", "/admin/projects/synthgraph");
  const metadata = { ...(project.body.draft ?? project.body.published), media: { kind: "image", asset: uploaded.body, alt: "The team at the demo", width: 1600, height: 900 } };
  const saved = await owner.request("PUT", "/admin/projects/synthgraph/draft", { metadata }, { "if-match": String(project.body.version) });
  assert.ok(saved.status < 300, JSON.stringify(saved.body));
  assert.equal((await owner.request("DELETE", `/admin/assets/${uploaded.body.id}`)).status, 409, "a project draft shows it");
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const served = await download();
  assert.equal(served.status, 200);
  assert.equal(served.headers.get("content-type"), "image/webp");
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), webp);
});

test("video uploads: refused until R2 is configured; then a signed PUT for one object of exact type and size", async () => {
  assert.deepEqual((await owner.request("GET", "/admin/media/status")).body, { video: false });
  const request = { kind: "video", size: 1_500_000, sha256: "c".repeat(64) };
  assert.equal((await owner.request("POST", "/admin/media/uploads", request)).status, 409);
  assert.equal((await new Browser(server.url).request("POST", "/admin/media/uploads", request)).status, 401);
  const { loadConfig } = await import("../src/config.ts");
  const { MediaService } = await import("../src/content/media.service.ts");
  const env = { ...process.env, PUBLIC_SITE_ORIGIN: "http://localhost:8443", ADMIN_EMAIL: "owner@example.dev", DATABASE_URL: "postgres://x", MAGIC_LINK_PEPPER: "p".repeat(40), BUILD_READ_TOKEN: "b".repeat(40), EMAIL_TRANSPORT: "console" };
  const r2 = { R2_ACCOUNT_ID: "0123456789abcdef0123456789abcdef", R2_ACCESS_KEY_ID: "key", R2_SECRET_ACCESS_KEY: "s".repeat(40), R2_BUCKET: "portfolio", MEDIA_PUBLIC_BASE: "https://media.example.dev" };
  assert.equal(loadConfig(env).requestsPerMinute, 120, "production default");
  assert.equal(loadConfig({ ...env, RATE_LIMIT_PER_MINUTE: "1000" }).requestsPerMinute, 1000, "raised for local browser tests");
  assert.throws(() => loadConfig({ ...env, PUBLIC_SITE_ORIGIN: "https://example.dev", EMAIL_TRANSPORT: "brevo", BREVO_API_KEY: "k", EMAIL_FROM: "a@example.dev", RATE_LIMIT_PER_MINUTE: "1000" }), /local tests only/);
  assert.throws(() => loadConfig({ ...env, R2_BUCKET: "portfolio" }), /needs all of/);
  assert.throws(() => loadConfig({ ...env, ...r2, MEDIA_PUBLIC_BASE: "https://pub-123.r2.dev" }), /not r2\.dev/);
  const media = new MediaService(loadConfig({ ...env, ...r2 }));
  const signed = media.sign(request, new Date("2026-12-05T10:00:00Z"));
  const url = new URL(signed.uploadUrl);
  assert.equal(url.host, "0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com");
  assert.equal(url.pathname, `/portfolio/video/${"c".repeat(64)}.mp4`);
  assert.equal(url.searchParams.get("X-Amz-Expires"), "600");
  assert.equal(url.searchParams.get("X-Amz-SignedHeaders"), "content-length;content-type;host");
  assert.equal(signed.publicUrl, `https://media.example.dev/video/${"c".repeat(64)}.mp4`);
  const detail = (pattern: RegExp) => (error: any) => pattern.test(error.getResponse().detail);
  assert.throws(() => media.sign({ ...request, size: 300 * 1024 * 1024 }), detail(/larger than 200 MB/));
  assert.throws(() => media.sign({ ...request, kind: "zip" }), detail(/kind must be/));
  assert.equal(media.sign({ kind: "poster", size: 2000, sha256: "d".repeat(64) }).headers["content-type"], "image/webp");
});

test("CV upload: PDFs only, the build downloads only the published file, and a linked file cannot be deleted", async () => {
  const pdf = Buffer.from("%PDF-1.7\nfake cv\n%%EOF\n");
  const upload = (bytes: Uint8Array, name = "My CV (2026).PDF") => owner.request("POST", "/admin/assets", bytes, { "content-type": "application/pdf", "x-filename": encodeURIComponent(name) });
  assert.equal((await upload(Buffer.from("<html>not a pdf"))).status, 415);
  assert.equal((await new Browser(server.url).request("POST", "/admin/assets", pdf, { "content-type": "application/pdf" })).status, 401);
  const uploaded = await upload(pdf);
  assert.equal(uploaded.status, 201, JSON.stringify(uploaded.body));
  assert.equal(uploaded.body.filename, "my-cv-2026.pdf");
  assert.equal(uploaded.body.size, pdf.length);
  assert.equal((await owner.request("GET", "/admin/assets")).body[0].id, uploaded.body.id);
  const download = () => new Browser(server.url).request("GET", `/public/assets/${uploaded.body.id}`, undefined, { authorization: `Bearer ${"b".repeat(40)}` });
  assert.equal((await download()).status, 404, "not linked by a publish yet");
  const resume = await owner.request("GET", "/admin/sections/resume");
  const saved = await owner.request("PUT", "/admin/sections/resume", { content: { label: "Download CV", asset: uploaded.body } }, { "if-match": String(resume.body.version) });
  assert.ok(saved.status < 300, JSON.stringify(saved.body));
  assert.equal((await owner.request("DELETE", `/admin/assets/${uploaded.body.id}`)).status, 409, "the draft links it");
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const file = await fetch(`${server.url}/public/assets/${uploaded.body.id}`, { headers: { authorization: `Bearer ${"b".repeat(40)}` } });
  assert.equal(file.status, 200);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), pdf);
  const fileWrongToken = await fetch(`${server.url}/public/assets/${uploaded.body.id}`, { headers: { authorization: "Bearer wrong" } });
  assert.equal(fileWrongToken.status, 401);
  assert.equal((await build()).body.document.resume.asset.sha256, uploaded.body.sha256);
});

test("presentation documents: config defaults until edited, validated on save, published in the snapshot with the hash", async () => {
  const listed = await owner.request("GET", "/admin/documents");
  assert.ok(listed.body.some((entry: { key: string; customized: boolean }) => entry.key === "theme" && !entry.customized));
  const theme = await owner.request("GET", "/admin/documents/theme");
  assert.equal(theme.status, 200);
  assert.equal(theme.body.customized, false, "the repository's theme is the default");
  const changed = structuredClone(theme.body.published);
  changed.color.ink = "#121212";
  const bad = structuredClone(theme.body.published);
  bad.color.ink = "red; background:url(x)";
  assert.equal((await owner.request("PUT", "/admin/documents/theme", { content: bad }, { "if-match": "0" })).status, 400, "theme values are validated");
  const home = await owner.request("GET", "/admin/documents/page:home");
  const unknownType = structuredClone(home.body.published);
  unknownType.children.push({ id: "mystery", type: "mystery_widget" });
  const refused = await owner.request("PUT", "/admin/documents/page:home", { content: unknownType });
  assert.equal(refused.status, 400);
  assert.match(refused.body.detail, /unregistered type mystery_widget/);
  assert.equal((await owner.request("GET", "/admin/documents/page:nope")).status, 404, "new pages are a code change");
  assert.equal((await owner.request("GET", "/admin/documents/page:constructor")).status, 404, "inherited object keys are not pages");
  assert.equal((await owner.request("PUT", "/admin/documents/theme", { content: changed }, { "if-match": "0" })).status, 200);
  assert.equal((await owner.request("PUT", "/admin/documents/theme", { content: changed }, { "if-match": "0" })).status, 409, "stale version");
  assert.equal((await owner.request("GET", "/admin/preview")).body.presentation.theme.color.ink, "#121212", "preview shows drafts");
  assert.notEqual((await build()).body.presentation?.theme?.color?.ink, "#121212", "drafts are private");
  assert.equal((await owner.request("POST", "/admin/publish")).status, 200);
  const snapshot = await build();
  assert.equal(snapshot.body.presentation.theme.color.ink, "#121212");
  assert.ok(snapshot.body.presentation.pages.home && snapshot.body.presentation.site.routes);
  assert.deepEqual(snapshot.body.presentation.customized, ["theme"], "only the edited theme is marked customised; the build uses its own config/ for the rest");
  const { createHash } = await import("node:crypto");
  const { snapshotHash } = await import("../../../src/app/application/canonicalJson.ts");
  assert.equal(snapshot.body.source.hash, snapshotHash(snapshot.body.document, snapshot.body.presentation, (text: string) => createHash("sha256").update(text).digest("hex")));
  assert.equal((await owner.request("GET", "/admin/documents/theme")).body.customized, true);
});
