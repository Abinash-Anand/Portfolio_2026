import { dateKey } from "./periods.ts";

// One-time upgrade of a schemaVersion 2 portfolio document to schemaVersion 3 (lowLevelArchitecture.md §20.7):
// text periods become dates, technology lines become lists, education years become dates. Used by the migration
// script, the API's import endpoint and the API's database migration. Fails loudly on anything it cannot parse.

export const defaultMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const separator = /\s*[—–]\s*/;

function parseSide(text: string, months: readonly string[], fallbackYear?: string): string | null {
  const match = /^(?:([A-Za-z]{3,})\.?\s+)?(\d{4})$/.exec(text.trim()) ?? /^([A-Za-z]{3,})\.?$/.exec(text.trim());
  if (!match) return null;
  const [name, year] = match.length === 3 ? [match[1], match[2] ?? fallbackYear] : [match[1], fallbackYear];
  if (!year) return null;
  if (!name) return year;
  const index = months.findIndex((month) => month.toLowerCase() === name.slice(0, 3).toLowerCase());
  return index < 0 ? null : `${year}-${String(index + 1).padStart(2, "0")}`;
}

/** "Jun—Aug 2026" → {start: "2026-06", end: "2026-08"}; "2023—Now" → {start: "2023", end: null}. */
export function parsePeriod(period: string, present: string, months: readonly string[] = defaultMonths): { start: string; end: string | null } {
  const [left, right, ...rest] = period.split(separator);
  if (!left || !right || rest.length) throw new Error(`cannot read the period "${period}"`);
  const end = right.trim().toLowerCase() === present.toLowerCase() ? null : parseSide(right, months);
  if (end === undefined || (end === null && right.trim().toLowerCase() !== present.toLowerCase())) throw new Error(`cannot read the end of "${period}"`);
  const start = parseSide(left, months, end?.slice(0, 4));
  if (!start) throw new Error(`cannot read the start of "${period}"`);
  if (end !== null && dateKey(end) < dateKey(start)) throw new Error(`"${period}" ends before it starts`);
  return { start, end };
}

type Json = Record<string, any>;

/** Returns a complete schemaVersion 3 document; an already complete one comes back unchanged. */
export function upgradePortfolioDocument(input: unknown, today = new Date()): unknown {
  const document = input as Json;
  if (!document || typeof document !== "object") return input;
  if (document.schemaVersion === 3) return completeContentModel(document);
  if (document.schemaVersion !== 2) return input;
  const present = "Now";
  const months = defaultMonths;
  return completeContentModel({
    ...document,
    schemaVersion: 3,
    experience: upgradeExperience(document.experience, present, months),
    education: upgradeEducation(document.education, today),
    labels: { ...document.labels, present, months },
  });
}

export function upgradeExperience(entries: unknown, present = "Now", months: readonly string[] = defaultMonths): unknown {
  if (!Array.isArray(entries)) return entries;
  return entries.map((entry: Json) => {
    if (typeof entry?.period !== "string") return entry;
    const { period, tech, ...rest } = entry;
    return { ...rest, ...parsePeriod(period, present, months), technologies: typeof tech === "string" ? tech.split(/\s*·\s*/).filter(Boolean) : [] };
  });
}

export function upgradeEducation(chapters: unknown, today = new Date()): unknown {
  if (!Array.isArray(chapters)) return chapters;
  return chapters.map((chapter: Json) => {
    if (typeof chapter?.yearStart !== "string") return chapter;
    const { yearStart, yearEnd, ...rest } = chapter;
    return { ...rest, start: yearStart, end: yearEnd, endIsExpected: Number(yearEnd) > today.getFullYear() };
  });
}

// --- Content model v2, part 2 (task 2.3): disciplines, technology uses, evidence labels --------------------------

/** The initial discipline list; it is content, so the owner edits, removes or adds entries in the dashboard. */
export const defaultDisciplines = [
  { id: "frontend", label: "Frontend engineering", summary: "Interfaces that stay fast, accessible and clear as they grow." },
  { id: "backend", label: "Backend engineering", summary: "Services and APIs with clear boundaries and predictable behaviour." },
  { id: "testing", label: "Testing", summary: "Automated checks that make change safe." },
  { id: "software-design", label: "Software design", summary: "Code shaped by explicit decisions and trade-offs." },
  { id: "architecture", label: "Architecture", summary: "Systems split into parts that can change on their own." },
  { id: "system-design", label: "System design", summary: "Data flow, events and scale decided before they become problems." },
  { id: "devops", label: "DevOps", summary: "Builds, containers and pipelines that ship the work." },
];
export const defaultEvidenceLabels = { verified: "Verified", author_reported: "Self-reported", prototype: "Prototype" };

const mentions = (values: readonly unknown[], words: readonly string[]) => values.some((value) => typeof value === "string" && words.some((word) => value.toLowerCase().includes(word)));

/** First-pass discipline tags from a project's own content; the owner reviews them in the dashboard. */
export function suggestDisciplines(metadata: Json): string[] {
  const stack: string[] = metadata.stack ?? [];
  const highlights: unknown[] = (metadata.highlights ?? []).map((item: unknown) => (typeof item === "string" ? item : (item as Json)?.text));
  const study: Json = metadata.caseStudyContent ?? {};
  const category = [metadata.category, metadata.kicker].filter(Boolean);
  const tags: string[] = [];
  if (mentions(stack, ["angular", "react", "next", "vue", "svelte", "html"])) tags.push("frontend");
  if (mentions(stack, ["node", "nest", "express", "spring", "fastapi", "django", "go", "python", "java"])) tags.push("backend");
  if (mentions([...stack, ...highlights], ["test", "pytest", "vitest", "jest"])) tags.push("testing");
  if ((study.technicalDecisions?.length ?? 0) > 0 || mentions(highlights, ["boundar", "design"])) tags.push("software-design");
  if (study.architecture || (metadata.narrative?.architecture?.length ?? 0) > 0) tags.push("architecture");
  if (mentions([...category, ...stack], ["event", "distributed", "system", "platform", "kafka", "rabbitmq", "grpc", "websocket", "redis"])) tags.push("system-design");
  if (mentions([...stack, ...highlights], ["docker", "kubernetes", "ci/cd", "ci / cd"])) tags.push("devops");
  return tags;
}

const squash = (value: string) => value.toLowerCase().replace(/\s+/g, "");

/** "SynthGraph · Letstream" → [{project: "synthgraph"}, {label: "Letstream"}], matching project titles loosely. */
export function upgradeTechnologies(groups: unknown, projects: readonly Json[]): unknown {
  if (!Array.isArray(groups)) return groups;
  const bySquashedTitle = new Map(projects.map((project) => [squash(project.metadata?.title ?? project.slug), project.slug]));
  return groups.map((group: Json) => ({
    ...group,
    items: (group.items ?? []).map((item: Json) => {
      if (typeof item.usedIn !== "string") return item;
      return { ...item, usedIn: item.usedIn.split(/\s*·\s*/).filter(Boolean).map((part: string) => (bySquashedTitle.has(squash(part)) ? { project: bySquashedTitle.get(squash(part)) } : { label: part })) };
    }),
  }));
}

/** Adds the task 2.3 fields to a schemaVersion 3 document when they are missing; idempotent. */
/** Starting copy for the separate pages (task 3.2); edited in the dashboard afterwards. */
export const defaultPages = {
  links: { label: "Pages", items: [{ label: "Home", to: "/" }, { label: "Projects", to: "/projects" }, { label: "Experience", to: "/experience" }, { label: "About", to: "/about" }, { label: "Contact", to: "/contact" }] },
  projects: { eyebrow: "Projects", title: "Projects", intro: "Every project, with the problem, the decisions and what shipped.", description: "Projects and case studies." },
  experience: { eyebrow: "Experience", title: "Experience", intro: "Where I have worked and what I built there.", description: "Work experience." },
  about: { eyebrow: "About", title: "About", intro: "How I work, what I studied and the tools I use.", description: "Engineering principles, education and stack." },
  events: { eyebrow: "Field log", title: "Events", intro: "Hackathons, talks and competitions, newest first.", description: "Hackathons, talks and competitions." },
  contact: { eyebrow: "Contact", title: "Contact", intro: "What I can help with and how to reach me.", description: "Services and contact details." },
  notFound: { eyebrow: "404", title: "Page not found", message: "There is nothing at this address.", homeLabel: "Go to the home page", description: "Page not found." },
};

/** Headings and labels for "How I engineer" and the Field log (tasks 4.1–4.2). Unnumbered: they are not a sequence. */
export const defaultSectionHeadings = {
  engineering: { eyebrow: "How I engineer", title: "Every layer, with evidence.", note: "Each mark opens the project where the work happened." },
  events: { eyebrow: "Field log", title: "Built in public, against the clock.", note: "Hackathons, talks and competitions." },
};
export const defaultSectionLabels = {
  overlay: { previewOpen: "Open" },
  event: { overlay: "Event", challenge: "The challenge", moments: "Moments", momentsHint: "Select a moment, or scroll", outcome: "Outcome", related: "Related project", openProject: "Open case study", next: "Next event", role: "My role", organizer: "Organiser" },
  caseStudy: { contents: "Contents", problem: "The problem", context: "Context", myRole: "My role", constraints: "Constraints", architecture: "Architecture", layerSuffix: "layer", stackHint: "Select a layer, or scroll the chapters", decisions: "Decisions I made", why: "Why", considered: "Considered", principles: "Principles I followed", learnings: "What I learned", next: "Next project", role: "Role", stack: "Stack" },
  legendEvidence: "Written evidence", legendTagged: "Worked on, evidence to come", allEvents: "View all events",
  eventKinds: { hackathon: "Hackathon", talk: "Talk", competition: "Competition", workshop: "Workshop", other: "Event" },
};
export const defaultPreviewShadow = "0 24px 48px -24px color-mix(in srgb, var(--color-ink) 45%, transparent)";
const withNewSections = (sections: Json) => ({ ...defaultSectionHeadings, ...sections });
const withNewLabels = (labels: Json) => ({ ...defaultSectionLabels, ...labels });

export function completeContentModel(input: unknown): unknown {
  const document = input as Json;
  if (!document || typeof document !== "object" || document.schemaVersion !== 3) return input;
  const firstTime = !Array.isArray(document.disciplines);
  const textUses = (document.technologies ?? []).some((group: Json) => (group.items ?? []).some((item: Json) => typeof item.usedIn === "string"));
  if (!firstTime && !textUses && document.labels?.evidence && document.labels?.overlay?.previewOpen && document.labels?.caseStudy && document.labels?.event && Array.isArray(document.events) && Array.isArray(document.results) && document.pages?.events && document.sections?.engineering && document.sections?.events && document.labels?.allEvents && document.labels?.eventKinds) return input;
  return {
    ...document,
    projects: firstTime ? (document.projects ?? []).map((project: Json) => ({ ...project, metadata: project.metadata?.disciplines ? project.metadata : { ...project.metadata, disciplines: suggestDisciplines(project.metadata ?? {}) } })) : document.projects,
    technologies: upgradeTechnologies(document.technologies, document.projects ?? []),
    disciplines: firstTime ? defaultDisciplines : document.disciplines,
    labels: withNewLabels(document.labels?.evidence ? { ...document.labels, overlay: { ...defaultSectionLabels.overlay, ...document.labels.overlay } } : { ...document.labels, evidence: defaultEvidenceLabels, overlay: { ...defaultSectionLabels.overlay, ...document.labels?.overlay } }),
    sections: withNewSections(document.sections),
    events: Array.isArray(document.events) ? document.events : [],
    results: Array.isArray(document.results) ? document.results : [],
    pages: document.pages ? { events: defaultPages.events, ...document.pages } : defaultPages,
  };
}
