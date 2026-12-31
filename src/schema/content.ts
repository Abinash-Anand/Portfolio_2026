import { z } from "zod";
import { CASE_STUDY_LABELS, SITE_LABELS, WALKTHROUGH_LABELS } from "./labelDefaults.ts";
import { dateKey, monthOrYearPattern } from "../app/application/periods.ts";

// The content contract (portfolio.json, the generated snapshot, project metadata and case studies) as Zod schemas,
// shared by the site, the build, the API and the dashboard. Errors keep the established, path-exact form
// `<source>.<path>: <message>` (see `contentError`).

// --- Primitives -------------------------------------------------------------------------------------------------

const text = z.string().refine((value) => value.trim().length > 0, "must be a non-empty string");
const rawText = z.string();
const isHttps = (href: string): boolean => {
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
};
const https = text.refine(isHttps, "must be an HTTPS URL without credentials");
const localPath = (extensions: RegExp) => (href: string) => /^\/(?!\/)[A-Za-z0-9_./-]+$/.test(href) && extensions.test(href) && !href.split("/").includes("..");
const imageUrl = text.refine((href) => localPath(/\.(jpg|jpeg|png|webp|avif|svg)$/i)(href) || isHttps(href), "must be a local image path or an HTTPS URL");
const resumeUrl = text.refine((href) => localPath(/\.pdf$/)(href) || isHttps(href), "must be a local PDF path or an HTTPS URL");
/** Case-study links: HTTPS, a local path or an in-page fragment. */
const safeHref = text.refine((href) => /^#[A-Za-z0-9_-]+$/.test(href) || localPath(/./)(href) || isHttps(href), "must be HTTPS without credentials, a local path or a fragment");
const relativePath = text.refine(
  (value) => !value.startsWith("/") && !value.includes("\\") && !value.split("/").some((segment) => !segment || segment === "." || segment === "..") && !/[:?#%\s]/.test(value),
  "must be a safe repository-relative path",
);
const email = text.refine((value) => /^[^\s@<>?&#]+@[^\s@<>?&#]+\.[^\s@<>?&#]+$/.test(value), "must be an email address");
const slug = text.refine((value) => /^[a-z0-9][a-z0-9._-]*$/.test(value) && ![".", ".."].includes(value), "must be a lowercase repository slug");
const labels = (count: number) => z.array(text).length(count, `must contain ${count} labels`);
const exactly = <T extends z.ZodType>(item: T, count: number) => z.array(item).length(count, `must contain ${count} items`);
const sectionId = z.enum(["top", "work", "experience", "stack", "about", "services", "contact"], "must reference an existing section");

function uniqueBy<T>(items: readonly T[], key: (item: T) => string, context: z.RefinementCtx, path: PropertyKey[], message = "must contain unique identities"): void {
  const seen = new Set<string>();
  for (const item of items) {
    const value = key(item);
    if (seen.has(value)) { context.addIssue({ code: "custom", message, path }); return; }
    seen.add(value);
  }
}

// --- Project visuals and case studies ----------------------------------------------------------------------------

export const TechnicalVisualSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.enum(["nodes", "radar"]), label: text }),
  z.strictObject({ kind: z.literal("pipeline"), labels: z.tuple([text, text, text]) }),
  z.strictObject({ kind: z.literal("retrieval"), labels: z.tuple([text, text, text, text]) }),
], { error: "must be an existing technical visual kind" });

const link = z.strictObject({ kind: z.enum(["repository", "demo", "documentation", "evidence", "other"]), label: text, href: safeHref });
const section = z.strictObject({ title: text.optional(), paragraphs: z.array(text).min(1, "must be an array with at least 1 items"), visualIds: z.array(text).optional() });
const results = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("not-documented"), note: text.optional() }),
  z.strictObject({
    status: z.literal("documented"),
    summary: section,
    metrics: z.array(z.strictObject({ label: text, value: z.number().finite(), unit: text, source: link })).optional(),
    links: z.array(link).optional(),
  }),
], { error: "must be documented or not-documented results" });
/** A diagram box. `tier` (1 = top) puts it on a row and `group` draws a labelled box around boxes that share it
 *  (case-study diagrams, 2026-12-25; both optional: without tiers the boxes stay one row in order). */
const node = z.strictObject({ id: text, label: text, responsibility: text.optional(), tier: z.number().int().min(1).max(9).optional(), group: text.optional() });
const connection = z.strictObject({ from: text, to: text, label: text.optional() });
/** `title`: the diagram's short name on its tab (e.g. System, One recall). */
const visualBase = { id: text, title: text.optional(), description: text, caption: text.optional(), source: link.optional() };
const graphKinds = ["architecture-diagram", "request-flow", "data-flow", "component-map", "deployment-topology"] as const;
const caseStudyVisual = z.discriminatedUnion("kind", [
  ...graphKinds.map((kind) => z.strictObject({ ...visualBase, kind: z.literal(kind), nodes: z.array(node).min(1, "must be an array with at least 1 items"), connections: z.array(connection) })),
  z.strictObject({ ...visualBase, kind: z.literal("sequence-flow"), participants: z.array(node).min(1, "must be an array with at least 1 items"), steps: z.array(z.strictObject({ from: text, to: text, message: text, note: text.optional() })) }),
  z.strictObject({ ...visualBase, kind: z.literal("code-excerpt"), language: text, code: text }),
  z.strictObject({ ...visualBase, kind: z.literal("terminal-excerpt"), commands: z.array(text).min(1, "must be an array with at least 1 items"), output: rawText.optional() }),
  z.strictObject({ ...visualBase, kind: z.literal("ui-evidence"), assetPath: safeHref, alt: text }),
] as unknown as [z.ZodObject, ...z.ZodObject[]], { error: "must be a supported structured visual kind" }).superRefine((visual, context) => {
  const record = visual as { nodes?: { id: string }[]; participants?: { id: string }[]; connections?: { from: string; to: string }[]; steps?: { from: string; to: string }[] };
  const nodes = record.nodes ?? record.participants;
  if (!nodes) return;
  const ids = nodes.map((item) => item.id);
  uniqueBy(ids, (id) => id, context, [], "must have unique identifiers");
  for (const edge of record.connections ?? record.steps ?? []) {
    if (!ids.includes(edge.from) || !ids.includes(edge.to)) { context.addIssue({ code: "custom", message: "connections must reference declared nodes/participants", path: [] }); return; }
  }
});
const decision = z.strictObject({
  id: text, title: text, decision: section, constraints: z.array(text).optional(), rationale: section.optional(),
  alternatives: z.array(z.strictObject({ approach: text, tradeOff: text })).optional(), implementation: section.optional(),
  result: results.optional(), learning: section.optional(),
});

export const CaseStudySchema = z.strictObject({
  projectSlug: slug, overview: section.optional(), context: section.optional(), problem: section.optional(), role: section.optional(),
  constraints: z.array(section).optional(), architecture: section.optional(), technicalDecisions: z.array(decision).optional(),
  implementation: section.optional(), challenges: z.array(section).optional(), results: results.optional(),
  learnings: z.array(section).optional(), visuals: z.array(caseStudyVisual).optional(), links: z.array(link).optional(),
}).superRefine((study, context) => {
  uniqueBy(study.technicalDecisions ?? [], (item) => item.id, context, ["technicalDecisions"], "must have unique identifiers");
  const visualIds = (study.visuals ?? []).map((item) => (item as { id: string }).id);
  uniqueBy(visualIds, (id) => id, context, ["visuals"], "must have unique identifiers");
  const references = (input: unknown): void => {
    if (!input || typeof input !== "object") return;
    const record = input as Record<string, unknown>;
    if (Array.isArray(record.visualIds)) for (const id of record.visualIds) if (!visualIds.includes(id as string)) context.addIssue({ code: "custom", message: `undeclared visual reference ${String(id)}`, path: [] });
    Object.values(record).forEach(references);
  };
  references(study);
});

export const NarrativeSchema = z.strictObject({ problem: text, constraints: text, decision: text, result: text, architecture: z.array(text) });
export const ImplementationSchema = z.strictObject({ lines: z.array(text), summary: text });

const evidenceLevel = z.enum(["verified", "author_reported", "prototype"]);
const disciplineId = text.refine((value) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "must be a discipline id (lowercase words joined by hyphens)");
const highlight = z.union([text, z.strictObject({ text, evidence: evidenceLevel, discipline: disciplineId.optional() })], { error: "must be text or {text, evidence, discipline?}" });

export const MAX_ASSET_BYTES = 5 * 1024 * 1024;
/** A file uploaded in the dashboard (the CV as PDF, images as WebP); the build copies it into the site. */
export const AssetRefSchema = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, "must be an asset id"),
  filename: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,80}\.(pdf|webp)$/, "must be a lowercase PDF or WebP file name"),
  sha256: z.string().regex(/^[a-f0-9]{64}$/, "must be a SHA-256 hex digest"),
  size: z.number().int().min(1).max(MAX_ASSET_BYTES),
});

const pixels = z.number().int().min(1).max(10_000);
const videoUrl = text.refine((href) => localPath(/\.(mp4|webm)$/i)(href) || isHttps(href), "must be a local video path or an HTTPS URL");
const captionsUrl = text.refine((href) => localPath(/\.vtt$/i)(href) || isHttps(href), "must be a local WebVTT path or an HTTPS URL");
/** A walkthrough or demo video (up to 2 min, silent, optional WebVTT captions), played on request on the case study or
 *  event page (docs/redesign/MEDIA.md). Separate from `media`, which stays the preview loop and cover. */
export const DemoVideoSchema = z.strictObject({ kind: z.literal("video"), src: videoUrl, poster: imageUrl, alt: text, width: pixels, height: pixels, captions: captionsUrl.optional(),
  /** Length in seconds, recorded at upload; shown on the play button. Optional (walkthroughs uploaded before it). */
  seconds: z.number().positive().max(600).optional() });

/** An image or a video shown with a project, an event or a moment (docs/redesign/MEDIA.md §1). Alt text is required. */
export const MediaRefSchema = z.union([
  z.strictObject({ kind: z.literal("image"), src: imageUrl.optional(), asset: AssetRefSchema.optional(), alt: text, width: pixels, height: pixels }),
  z.strictObject({ kind: z.literal("video"), src: videoUrl, poster: imageUrl, alt: text, width: pixels, height: pixels, captions: captionsUrl.optional() }),
], { error: "must be an image {kind, src or asset, alt, width, height} or a video {kind, src, poster, alt, width, height}" }).superRefine((media, context) => {
  if (media.kind !== "image") return;
  if (Boolean(media.src) === Boolean(media.asset)) context.addIssue({ code: "custom", message: "needs either an uploaded image or a src, not both", path: ["src"] });
  if (media.asset && !media.asset.filename.endsWith(".webp")) context.addIssue({ code: "custom", message: "an uploaded image must be WebP", path: ["asset", "filename"] });
});

/** A component inside an architecture tier; `layer` opens that layer's chapter. */
const tierComponent = z.strictObject({ label: text, detail: text.optional(), layer: slug.optional() });
/** One architecture tier (presentation, application, data, delivery …), top first; `link` names the connection to the tier below. */
export const TierSchema = z.strictObject({ name: text, components: z.array(tierComponent).min(1, "must list at least one component"), link: text.optional(), infra: z.boolean().optional() });
/** A layer chapter of the case study (frontend, backend, data …). */
export const LayerSchema = z.strictObject({ id: slug, name: text, title: text, what: text, stack: z.array(text).optional(), points: z.array(text).optional(), code: text.optional() });
/** A fact-sheet row on the case-study cover (case-study structure, 2026-12-25): e.g. Status / Live, Team / Solo, Tests / 540. */
export const ProjectFactSchema = z.strictObject({ label: text, value: text });
/** A screenshot or photo in the case study's media stage, with an optional caption shown under it. */
export const GalleryItemSchema = z.strictObject({ media: MediaRefSchema, caption: text.optional() });
const gallery = z.array(GalleryItemSchema).max(12).optional();
/** A chapter of the walkthrough video: where it starts (seconds) and its name; shown as jump buttons under the player. */
export const WalkthroughChapterSchema = z.strictObject({ at: z.number().min(0).max(600), label: text });
/** An engineering principle, tied to where it was applied and the fact in this project that shows it. */
export const ProjectPrincipleSchema = z.strictObject({ statement: text, where: text, evidence: text });

export const ProjectMetadataSchema = z.strictObject({
  schemaVersion: z.literal(1),
  title: text.optional(), summary: text.optional(), category: text.optional(), kicker: text.optional(), role: text.optional(), year: text.optional(),
  outcome: text.optional(), result: z.strictObject({ value: text, label: text }).optional(),
  stack: z.array(text).optional(), highlights: z.array(highlight).optional(), disciplines: z.array(disciplineId).optional(),
  order: z.number().int().min(0).refine(Number.isSafeInteger, "must be a non-negative safe integer").optional(),
  featured: z.boolean().optional(), hidden: z.boolean().optional(),
  links: z.array(z.strictObject({ kind: z.enum(["repository", "demo", "documentation", "evidence", "other"]), label: text, href: https })).optional(),
  caseStudy: z.strictObject({ path: relativePath.refine((value) => value.endsWith(".json"), "must reference a structured JSON file"), title: text.optional(), summary: text.optional() }).optional(),
  technicalVisuals: z.array(z.strictObject({
    id: text, kind: z.enum(["architecture-diagram", "request-flow", "data-flow", "component-map", "sequence-flow", "deployment-topology", "code-excerpt", "terminal-excerpt", "ui-evidence"]),
    path: relativePath, description: text,
  })).optional(),
  visual: TechnicalVisualSchema.optional(),
  narrative: NarrativeSchema.optional(),
  implementation: ImplementationSchema.optional(),
  caseStudyContent: CaseStudySchema.optional(),
  tiers: z.array(TierSchema).optional(), layers: z.array(LayerSchema).optional(), principles: z.array(ProjectPrincipleSchema).optional(),
  media: MediaRefSchema.optional(),
  /** Walkthrough video (optional, additive): shown as "Watch the walkthrough" on the detail page. */
  demo: DemoVideoSchema.optional(),
  /** Case-study structure (owner, 2026-12-25; all optional, additive): the cover's fact sheet, the walkthrough's chapters
   *  and the media stage's Screens and Photos tabs. */
  facts: z.array(ProjectFactSchema).max(8).optional(), walkthroughChapters: z.array(WalkthroughChapterSchema).max(12).optional(),
  screens: gallery, photos: gallery,
}).superRefine((metadata, context) => {
  uniqueBy(metadata.layers ?? [], (layer) => layer.id, context, ["layers"], "must have unique identifiers");
  const layerIds = new Set((metadata.layers ?? []).map((layer) => layer.id));
  (metadata.tiers ?? []).forEach((tier, index) => tier.components.forEach((component, position) => {
    if (component.layer && !layerIds.has(component.layer)) context.addIssue({ code: "custom", message: `refers to an unknown layer ${component.layer}`, path: ["tiers", index, "components", position, "layer"] });
  }));
  if (metadata.caseStudy && metadata.caseStudyContent) context.addIssue({ code: "custom", message: "cannot coexist with a caseStudy file reference", path: ["caseStudyContent"] });
  uniqueBy(metadata.technicalVisuals ?? [], (item) => item.id, context, ["technicalVisuals"], "must have unique identifiers");
});

export const ResultSourceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("project"), id: slug }),
  z.strictObject({ kind: z.literal("experience"), id: text }),
]);
export const ResultSchema = z.strictObject({ value: text, label: text, source: ResultSourceSchema });

// --- Files ------------------------------------------------------------------------------------------------------

// Uploaded files (the CV, images) and media references are defined with the project schema above.

// --- Events -----------------------------------------------------------------------------------------------------

const isoDate = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "must be a date as YYYY-MM-DD").refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value), "must be a real calendar date");

export const EventSchema = z.strictObject({
  slug: text.refine((value) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "must be lowercase words joined by hyphens"),
  kind: z.enum(["hackathon", "talk", "competition", "workshop", "other"]),
  title: text, organizer: text.optional(), location: text.optional(),
  start: isoDate, end: isoDate.optional(),
  role: text.optional(), built: text.optional(),
  outcome: z.strictObject({ text, evidence: evidenceLevel }).optional(),
  links: z.array(z.strictObject({ label: text, href: https })),
  project: slug.optional(),
  disciplines: z.array(disciplineId).optional(),
  /** What the event asked for, one paragraph per entry. */
  challenge: z.array(text).optional(),
  /** Moments in order (kickoff, first demo, pitch …); media is added in Phase D. */
  moments: z.array(z.strictObject({ when: text, title: text, text, media: MediaRefSchema.optional() })).optional(),
  media: MediaRefSchema.optional(),
  /** Walkthrough video (optional, additive): shown as "Watch the walkthrough" on the detail page. */
  demo: DemoVideoSchema.optional(),
}).refine((event) => !event.end || event.end >= event.start, { message: "must not end before it starts", path: ["end"] });

// --- Site document ------------------------------------------------------------------------------------------------

const heading = z.strictObject({ index: text.optional(), eyebrow: text, title: text, note: text.optional() });
const story = z.strictObject({ paragraphs: z.array(text) });
const principle = z.strictObject({ id: text, label: text, statement: text, explanation: text, evidence: exactly(z.strictObject({ label: text, descriptor: text }), 4) });
const metaRow = z.strictObject({ label: text, value: text });
/** "YYYY-MM" or "YYYY". */
const monthOrYear = z.string().regex(monthOrYearPattern, "must be a date as YYYY-MM or YYYY");
/** Order check only between well-formed dates (a malformed one is reported by its own field). */
const notBefore = (start: string, end: string | null) => end === null || !monthOrYearPattern.test(start) || !monthOrYearPattern.test(end) || dateKey(end) >= dateKey(start);
const educationChapter = z.strictObject({ id: text, chapterLabel: text, start: monthOrYear, end: monthOrYear, endIsExpected: z.boolean(), institution: text, degreeShort: text, field: text, metaPrimary: metaRow, metaSecondary: metaRow })
  .refine((chapter) => notBefore(chapter.start, chapter.end), { message: "must not end before it starts", path: ["end"] });
const experienceEntry = z.strictObject({ id: text, disciplines: z.array(disciplineId).optional(), company: text, role: text, start: monthOrYear, end: monthOrYear.nullable(), technologies: z.array(text), description: text, story: story.optional(), highlights: z.array(text).optional() })
  .refine((entry) => notBefore(entry.start, entry.end), { message: "must not end before it starts", path: ["end"] });

const pageCopy = z.strictObject({ eyebrow: text, title: text, intro: text.optional(), description: text });
const legalPage = z.strictObject({ eyebrow: text, title: text, description: text, sections: z.array(z.strictObject({ heading: text.optional(), body: text })).min(1).max(20) });
const internalPath = z.string().regex(/^\/[a-z0-9/-]*$/, "must be a site path such as /projects");
export const PagesSchema = z.strictObject({
  links: z.strictObject({ label: text, items: z.array(z.strictObject({ label: text, to: internalPath })).min(1) }),
  projects: pageCopy, experience: pageCopy, about: pageCopy, contact: pageCopy, events: pageCopy,
  notFound: z.strictObject({ eyebrow: text, title: text, message: text, homeLabel: text, description: text }),
  /** Website audit (2026-12-31): Impressum and privacy pages. Each page, and its footer link, exists only when filled in. */
  impressum: legalPage.optional(),
  privacy: legalPage.optional(),
});

export const PortfolioDocumentSchema = z.strictObject({
  schemaVersion: z.literal(3),
  fixture: z.boolean(),
  person: z.strictObject({ name: text, role: text, location: text, statement: text, summary: text, portrait: imageUrl }),
  navigation: z.strictObject({ label: text, initialSection: sectionId, links: z.array(z.strictObject({ section: sectionId, label: text })), contact: z.strictObject({ section: sectionId, label: text, cursor: text }) }),
  hero: z.strictObject({ visual: TechnicalVisualSchema, scrollCue: z.strictObject({ label: text, section: sectionId }) }),
  sections: z.strictObject({ projects: heading, experience: heading, stack: heading, about: heading, services: heading, engineering: heading, events: heading }),
  projects: z.array(z.strictObject({ slug, metadata: ProjectMetadataSchema, repositoryUrl: https.nullable(), liveUrl: https.nullable() })),
  results: z.array(ResultSchema).optional(),
  projectDetail: z.strictObject({
    storySteps: labels(4), decisionLabels: labels(4), sectionLabels: labels(4), implementation: ImplementationSchema,
    architecture: z.strictObject({ activeLabel: text, descriptionSuffix: text }),
    caseStudyLabels: z.strictObject({
      overview: text, context: text, role: text, category: text, decisions: text, rationale: text, alternatives: text, chosen: text,
      implementationDetail: text, technicalSurface: text, learnings: text, metrics: text, links: text, undocumentedResult: text, questions: labels(4),
    }).optional(),
  }),
  experience: z.array(experienceEntry),
  technologies: z.array(z.strictObject({ label: text, items: z.array(z.strictObject({
    name: text,
    depth: z.enum(["daily", "shipped", "familiar"]).optional(),
    /** `note`: how the tool was used there (optional, shown in the stack matrix inspector). */
    usedIn: z.array(z.union([z.strictObject({ project: slug, note: text.optional() }), z.strictObject({ label: text, note: text.optional() })], { error: "must be {project: <slug>} or {label: <text>}, each with an optional note" })).min(1, "must name at least one project or place"),
  })) })),
  disciplines: z.array(z.strictObject({ id: disciplineId, label: text, summary: text })),
  events: z.array(EventSchema),
  education: exactly(educationChapter, 2),
  about: z.strictObject({ description: text, location: text, exploration: text, interestsLabel: text, interests: z.array(text) }),
  engineeringPrinciples: exactly(principle, 4),
  /** `evidence` (owner, 2026-12-24; designTaskList.md DS2): the capability on home's "How I engineer" fold: one line on how
   * the work is done, where it was proven (a project slug, an experience id or "site" for this portfolio, each with one
   * line and an optional picture path) and the tools used, whose places come from `technologies[].items[].usedIn`. */
  services: z.array(z.strictObject({ id: text, title: text, description: text, story: story.optional(), evidence: z.strictObject({
    how: text,
    proofs: z.array(z.strictObject({ ref: text, line: text, image: text.optional() })).max(4),
    tools: z.array(text).max(8),
  }).optional() })),
  contact: z.strictObject({
    email, calendly: https.optional(), booking: z.strictObject({ label: text, detail: text, accessibleLabel: text }).optional(),
    availability: text, location: text, headingLines: z.array(text), cursor: text, socials: z.array(z.strictObject({ label: text, href: https })),
    /** Website audit (2026-12-31): what the owner is looking for, as short facts (role type, hours, start, location,
     * languages). Shown on the home hero's first screen and in Contact. */
    facts: z.array(z.strictObject({ label: text, value: text })).max(6).optional(),
  }),
  resume: z.union([
    z.strictObject({ label: text, href: resumeUrl }),
    z.strictObject({ label: text, asset: AssetRefSchema.refine((asset) => asset.filename.endsWith(".pdf"), "the CV must be a PDF") }),
  ], { error: "must be {label, href} or {label, asset}" }).nullable(),
  footer: z.strictObject({ statement: text, backToTop: text }),
  pages: PagesSchema,
  labels: z.strictObject({
    overlay: z.strictObject({ close: text, closeAria: text, previewOpen: text }), projectOverlay: text, experienceOverlay: text, serviceOverlay: text,
    projectCta: text, projectCursor: text, projectVisualPrefix: text, experienceCursor: text, serviceCursor: text, caseProgressAria: text,
    usedIn: text, experienceTechnologies: text, capability: text, discussProject: text, experienceTimelineAria: text,
    experienceScrollHint: text, experienceExpand: text, principleSelectorAria: text, educationLabel: text,
    present: text, months: z.array(text).length(12, "must contain 12 month names"),
    evidence: z.strictObject({ verified: text, author_reported: text, prototype: text }),
    legendEvidence: text, legendTagged: text, allEvents: text,
    event: z.strictObject({ overlay: text, challenge: text, moments: text, momentsHint: text, outcome: text, related: text, openProject: text, next: text, role: text, organizer: text, walkthrough: text.default(WALKTHROUGH_LABELS.walkthrough), captions: text.default(WALKTHROUGH_LABELS.captions) }),
    caseStudy: z.strictObject({ contents: text, problem: text, context: text, myRole: text, constraints: text, architecture: text, layerSuffix: text, stackHint: text, decisions: text, why: text, considered: text, principles: text, learnings: text, next: text, role: text, stack: text, walkthrough: text.default(WALKTHROUGH_LABELS.walkthrough), captions: text.default(WALKTHROUGH_LABELS.captions),
      media: text.default(CASE_STUDY_LABELS.media), walkthroughTab: text.default(CASE_STUDY_LABELS.walkthroughTab), screens: text.default(CASE_STUDY_LABELS.screens), photos: text.default(CASE_STUDY_LABELS.photos), chapters: text.default(CASE_STUDY_LABELS.chapters),
      diagram: text.default(CASE_STUDY_LABELS.diagram), asText: text.default(CASE_STUDY_LABELS.asText), talksTo: text.default(CASE_STUDY_LABELS.talksTo), calledBy: text.default(CASE_STUDY_LABELS.calledBy), diagramHint: text.default(CASE_STUDY_LABELS.diagramHint) }),
    eventKinds: z.strictObject({ hackathon: text, talk: text, competition: text, workshop: text, other: text }),
    skipToContent: text.default(SITE_LABELS.skipToContent),
  }),
}).superRefine((document, context) => {
  if (Boolean(document.contact.calendly) !== Boolean(document.contact.booking)) context.addIssue({ code: "custom", message: "calendly and booking labels must be supplied together or both omitted", path: ["contact"] });
  document.projects.forEach((project, index) => {
    const content = project.metadata.caseStudyContent;
    if (content && content.projectSlug !== project.slug) context.addIssue({ code: "custom", message: "must match its project slug", path: ["projects", index, "metadata", "caseStudyContent", "projectSlug"] });
  });
  uniqueBy(document.projects, (project) => project.slug, context, ["projects"]);
  uniqueBy(document.experience, (item) => item.id, context, ["experience"]);
  const projectSlugs = new Set(document.projects.map((project) => project.slug));
  const experienceIds = new Set(document.experience.map((entry) => entry.id));
  (document.results ?? []).forEach((result, index) => {
    if (result.source.kind === "project" && !projectSlugs.has(result.source.id)) context.addIssue({ code: "custom", message: `unknown project ${result.source.id}`, path: ["results", index, "source", "id"] });
    if (result.source.kind === "experience" && !experienceIds.has(result.source.id)) context.addIssue({ code: "custom", message: `unknown experience ${result.source.id}`, path: ["results", index, "source", "id"] });
  });
  uniqueBy(document.education, (item) => item.id, context, ["education"]);
  uniqueBy(document.services, (item) => item.id, context, ["services"]);
  uniqueBy(document.technologies, (group) => group.label, context, ["technologies"]);
  uniqueBy(document.navigation.links, (link) => link.section, context, ["navigation", "links"]);
  document.technologies.forEach((group, index) => uniqueBy(group.items, (item) => item.name, context, ["technologies", index, "items"]));
  uniqueBy(document.disciplines, (discipline) => discipline.id, context, ["disciplines"]);
  // Discipline references must resolve. (Project references in technology uses may name a project that is hidden or
  // deleted: hiding a project must never block publishing, so the site simply leaves such a reference out.)
  const disciplineIds = new Set(document.disciplines.map((discipline) => discipline.id));
  const checkDiscipline = (id: string | undefined, path: PropertyKey[]) => { if (id !== undefined && !disciplineIds.has(id)) context.addIssue({ code: "custom", message: `unknown discipline ${id}`, path }); };
  document.projects.forEach((project, index) => {
    project.metadata.disciplines?.forEach((id, position) => checkDiscipline(id, ["projects", index, "metadata", "disciplines", position]));
    project.metadata.highlights?.forEach((item, position) => { if (typeof item !== "string") checkDiscipline(item.discipline, ["projects", index, "metadata", "highlights", position, "discipline"]); });
  });
  document.experience.forEach((entry, index) => entry.disciplines?.forEach((id, position) => checkDiscipline(id, ["experience", index, "disciplines", position])));
  document.events.forEach((event, index) => event.disciplines?.forEach((id, position) => checkDiscipline(id, ["events", index, "disciplines", position])));
  uniqueBy(document.events, (event) => event.slug, context, ["events"]);

});

/** The build's generated snapshot: `{schemaVersion: 1, source, document}`. */
export const GeneratedPortfolioSchema = z.strictObject({
  schemaVersion: z.literal(1),
  source: z.union([
    z.strictObject({ mode: z.enum(["repository", "fixture"]) }),
    z.strictObject({ mode: z.literal("api"), hash: z.string().regex(/^[a-f0-9]{64}$/), publishedAt: z.string(), jobId: z.string() }),
  ], { error: 'must be {mode: "repository" | "fixture"} or an api publish {mode, hash, publishedAt, jobId}' }),
  document: z.unknown(),
  /** Theme, site and pages published from the dashboard; validated by parsePresentation. */
  presentation: z.unknown().optional(),
}, { error: "unsupported field" });

// --- Errors -------------------------------------------------------------------------------------------------------

function formatPath(path: readonly PropertyKey[]): string {
  return path.map((segment) => (typeof segment === "number" ? `[${segment}]` : `.${String(segment)}`)).join("");
}

/** The first issue as `<source><path>: <message>`, in the wording the content contract has always used. */
export function contentError(source: string, error: z.ZodError): Error {
  const issue = error.issues[0]!;
  let path: PropertyKey[] = [...issue.path];
  let message = issue.message;
  if (issue.code === "unrecognized_keys") {
    path = [...path, issue.keys[0]!];
    message = "is not supported";
  } else if (issue.code === "invalid_value" && !/^must /.test(issue.message)) {
    message = issue.values.length === 1 ? `must equal ${String(issue.values[0])}` : `must be one of ${issue.values.map(String).join(", ")}`;
  } else if (issue.code === "invalid_type" && !/^must |unsupported/.test(issue.message)) {
    message = issue.expected === "string" ? "must be a non-empty string" : issue.expected === "array" ? "must be an array" : issue.expected === "object" ? "must be an object" : issue.expected === "boolean" ? "must be boolean" : `must be ${issue.expected}`;
  } else if (issue.code === "too_small" && issue.origin === "number") {
    message = "must be a non-negative safe integer";
  }
  return new Error(`${source}${formatPath(path)}: ${message}`);
}

/**
 * Validates `value` and returns it unchanged (the schemas never transform content, and callers rely on getting their
 * own object back), or throws the first issue in contract wording.
 */
export function parseWith<T>(schema: z.ZodType<T>, value: unknown, source: string): T {
  const result = schema.safeParse(value);
  if (!result.success) throw contentError(source, result.error);
  return value as T;
}
