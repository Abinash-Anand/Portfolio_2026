import type { PortfolioProject } from "./portfolioProject.ts";
import type { RepositoryPortfolioMetadata } from "./repositoryProject.ts";

export type SectionId = "top" | "work" | "experience" | "stack" | "about" | "services" | "contact";
export type TechnicalVisualData =
  | { readonly kind: "nodes" | "radar"; readonly label: string }
  | { readonly kind: "pipeline"; readonly labels: readonly [string, string, string] }
  | { readonly kind: "retrieval"; readonly labels: readonly [string, string, string, string] };
export type SectionHeading = { readonly index?: string; readonly eyebrow: string; readonly title: string; readonly note?: string };
export type ProjectImplementation = { readonly lines: readonly string[]; readonly summary: string };
export type ResultSource = { readonly kind: "project"; readonly id: string } | { readonly kind: "experience"; readonly id: string };
export type PortfolioResult = { readonly value: string; readonly label: string; readonly source: ResultSource };
export type PortfolioProjectSource = {
  readonly slug: string;
  readonly metadata: RepositoryPortfolioMetadata;
  readonly repositoryUrl: string | null;
  readonly liveUrl: string | null;
};
/** `"YYYY-MM"` (month precision) or `"YYYY"` (year precision). */
export type MonthOrYear = string;
/** Experience as stored: dated, technologies as a list. The site's text is derived (see normalizePortfolio). */
export type ExperienceSource = {
  readonly id: string;
  readonly disciplines?: readonly string[];
  readonly company: string;
  readonly role: string;
  readonly start: MonthOrYear;
  readonly end: MonthOrYear | null;
  readonly technologies: readonly string[];
  readonly description: string;
  readonly story?: { readonly paragraphs: readonly string[] };
  readonly highlights?: readonly string[];
};
/** Experience as rendered: the source plus its derived period text ("Oct 2023—Now") and technology line. */
export type Experience = ExperienceSource & { readonly period: string; readonly tech: string };
export type CapabilityProof = { readonly ref: string; readonly line: string; readonly image?: string };
export type Capability = {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly story?: { readonly paragraphs: readonly string[] };
  /** Home's "How I engineer" fold (designTaskList.md DS2): how the work is done, where it was proven, the tools. */
  readonly evidence?: { readonly how: string; readonly proofs: readonly CapabilityProof[]; readonly tools: readonly string[] };
};
export type EducationMetaRow = { readonly label: string; readonly value: string };
export type EducationChapterSource = {
  readonly id: string;
  readonly chapterLabel: string;
  readonly start: MonthOrYear;
  readonly end: MonthOrYear;
  /** True while the end date is a planned graduation rather than a finished one. */
  readonly endIsExpected: boolean;
  readonly institution: string;
  readonly degreeShort: string;
  readonly field: string;
  readonly metaPrimary: EducationMetaRow;
  readonly metaSecondary: EducationMetaRow;
};
/** Education as rendered: the source plus its start and end years. */
export type EducationChapter = EducationChapterSource & { readonly yearStart: string; readonly yearEnd: string };
/** A discipline the evidence matrix and project tags refer to; the list is content, so new ones need no code. */
export type Discipline = { readonly id: string; readonly label: string; readonly summary: string };
/** Where a technology was used: a project (rendered with its title) or free text (an employer, a course). */
export type TechnologyUse = ({ readonly project: string } | { readonly label: string }) & { readonly note?: string };
/** One place a technology was used: a project (slug) or another place (a job), with an optional note on how. */
export type TechnologyPlace = { readonly name: string; readonly project?: string; readonly note?: string };
export type TechnologyDepth = "daily" | "shipped" | "familiar";
export type TechnologyGroupSource = { readonly label: string; readonly items: readonly { readonly name: string; readonly depth?: TechnologyDepth; readonly usedIn: readonly TechnologyUse[] }[] };
/** As rendered: "Used in" is one line of titles and labels; older documents default to shipped. */
export type TechnologyGroup = { readonly label: string; readonly items: readonly { readonly name: string; readonly depth: TechnologyDepth; readonly usedIn: string; readonly projects: readonly string[]; readonly places: readonly TechnologyPlace[] }[] };
/** A file uploaded in the dashboard; the build copies it to `/files/<filename>` after checking `sha256`. */
export type AssetRef = { readonly id: string; readonly filename: string; readonly sha256: string; readonly size: number };
/** An image or video as stored (an uploaded image is an asset until the build copies it to /media/). */
/** A walkthrough video (src/schema/content.ts DemoVideoSchema): played on request on the case study or event page. */
export type DemoVideo = { readonly kind: "video"; readonly src: string; readonly poster: string; readonly alt: string; readonly width: number; readonly height: number; readonly captions?: string; readonly seconds?: number };

export type MediaRef =
  | { readonly kind: "image"; readonly src?: string; readonly asset?: AssetRef; readonly alt: string; readonly width: number; readonly height: number }
  | { readonly kind: "video"; readonly src: string; readonly poster: string; readonly alt: string; readonly width: number; readonly height: number; readonly captions?: string };
/** As rendered: every image has a path or URL. */
export type MediaView =
  | { readonly kind: "image"; readonly src: string; readonly alt: string; readonly width: number; readonly height: number }
  | { readonly kind: "video"; readonly src: string; readonly poster: string; readonly alt: string; readonly width: number; readonly height: number; readonly captions?: string };
/** A hackathon, talk, competition or workshop (the Field log). Dates are full ISO dates. */
export type PortfolioEvent = {
  readonly slug: string;
  readonly kind: "hackathon" | "talk" | "competition" | "workshop" | "other";
  readonly title: string;
  readonly organizer?: string;
  readonly location?: string;
  readonly start: string;
  readonly end?: string;
  /** What the owner did there. */
  readonly role?: string;
  /** What was built or presented. */
  readonly built?: string;
  readonly outcome?: { readonly text: string; readonly evidence: "verified" | "author_reported" | "prototype" };
  readonly links: readonly { readonly label: string; readonly href: string }[];
  /** Slug of the related project, if any. */
  readonly project?: string;
  readonly disciplines?: readonly string[];
  /** What the event asked for, one paragraph per entry. */
  readonly challenge?: readonly string[];
  /** Moments in order (kickoff, first demo, pitch …). */
  readonly moments?: readonly { readonly when: string; readonly title: string; readonly text: string; readonly media?: MediaRef }[];
  readonly media?: MediaRef;
  readonly demo?: DemoVideo;
};
export type EngineeringPrincipleEvidence = { readonly label: string; readonly descriptor: string };
export type EngineeringPrinciple = {
  readonly id: string;
  readonly label: string;
  readonly statement: string;
  readonly explanation: string;
  readonly evidence: readonly [EngineeringPrincipleEvidence, EngineeringPrincipleEvidence, EngineeringPrincipleEvidence, EngineeringPrincipleEvidence];
};
export type PageCopy = { readonly eyebrow: string; readonly title: string; readonly intro?: string; readonly description: string };
export type PagesCopy = {
  readonly links: { readonly label: string; readonly items: readonly { readonly label: string; readonly to: string }[] };
  readonly projects: PageCopy; readonly experience: PageCopy; readonly about: PageCopy; readonly contact: PageCopy; readonly events: PageCopy;
  readonly notFound: { readonly eyebrow: string; readonly title: string; readonly message: string; readonly homeLabel: string; readonly description: string };
  readonly impressum?: LegalPage; readonly privacy?: LegalPage;
};
/** Impressum or privacy page: plain text sections (website audit 2026-12-31). */
export type LegalPage = { readonly eyebrow: string; readonly title: string; readonly description: string; readonly sections: readonly { readonly heading?: string; readonly body: string }[] };
export type PortfolioDocument = {
  readonly schemaVersion: 3;
  readonly fixture: boolean;
  readonly person: { readonly name: string; readonly role: string; readonly location: string; readonly statement: string; readonly summary: string; readonly portrait: string };
  readonly navigation: {
    readonly label: string;
    readonly initialSection: SectionId;
    readonly links: readonly { readonly section: SectionId; readonly label: string }[];
    readonly contact: { readonly section: SectionId; readonly label: string; readonly cursor: string };
  };
  readonly hero: { readonly visual: TechnicalVisualData; readonly scrollCue: { readonly label: string; readonly section: SectionId } };
  readonly sections: { readonly projects: SectionHeading; readonly experience: SectionHeading; readonly stack: SectionHeading; readonly about: SectionHeading; readonly services: SectionHeading; readonly engineering: SectionHeading; readonly events: SectionHeading };
  readonly projects: readonly PortfolioProjectSource[];
  readonly results?: readonly PortfolioResult[];
  readonly projectDetail: {
    readonly storySteps: readonly [string, string, string, string];
    readonly decisionLabels: readonly [string, string, string, string];
    readonly sectionLabels: readonly [string, string, string, string];
    readonly implementation: ProjectImplementation;
    readonly architecture: { readonly activeLabel: string; readonly descriptionSuffix: string };
    readonly caseStudyLabels?: {
      readonly overview: string; readonly context: string; readonly role: string; readonly category: string;
      readonly decisions: string; readonly rationale: string; readonly alternatives: string; readonly chosen: string;
      readonly implementationDetail: string; readonly technicalSurface: string; readonly learnings: string;
      readonly metrics: string; readonly links: string; readonly undocumentedResult: string;
      readonly questions: readonly [string, string, string, string];
    };
  };
  readonly experience: readonly ExperienceSource[];
  readonly technologies: readonly TechnologyGroupSource[];
  readonly disciplines: readonly Discipline[];
  readonly events: readonly PortfolioEvent[];
  readonly education: readonly [EducationChapterSource, EducationChapterSource];
  readonly about: { readonly description: string; readonly location: string; readonly exploration: string; readonly interestsLabel: string; readonly interests: readonly string[] };
  readonly engineeringPrinciples: readonly [EngineeringPrinciple, EngineeringPrinciple, EngineeringPrinciple, EngineeringPrinciple];
  readonly services: readonly Capability[];
  readonly contact: {
    readonly email: string; readonly availability: string; readonly location: string; readonly headingLines: readonly string[]; readonly cursor: string;
    readonly calendly?: string;
    readonly booking?: { readonly label: string; readonly detail: string; readonly accessibleLabel: string };
    readonly socials: readonly { readonly label: string; readonly href: string }[];
    /** What the owner is looking for ("Looking for" → "Working-student role"), up to six. */
    readonly facts?: readonly { readonly label: string; readonly value: string }[];
  };
  /** A CV: a link (repository file or URL) or a PDF uploaded in the dashboard (`asset`), or none. */
  readonly resume: { readonly label: string; readonly href: string } | { readonly label: string; readonly asset: AssetRef } | null;
  readonly footer: { readonly statement: string; readonly backToTop: string };
  /** Copy for the separate pages (/projects, /about, …) and the not-found page. */
  readonly pages: PagesCopy;
  readonly labels: {
    readonly overlay: { readonly close: string; readonly closeAria: string };
    readonly event: { readonly overlay: string; readonly challenge: string; readonly moments: string; readonly momentsHint: string; readonly outcome: string; readonly related: string; readonly openProject: string; readonly next: string; readonly role: string; readonly organizer: string; readonly walkthrough: string; readonly captions: string; };
    readonly caseStudy: { readonly contents: string; readonly problem: string; readonly context: string; readonly myRole: string; readonly constraints: string; readonly architecture: string; readonly layerSuffix: string; readonly stackHint: string; readonly decisions: string; readonly why: string; readonly considered: string; readonly principles: string; readonly learnings: string; readonly next: string; readonly role: string; readonly stack: string; readonly walkthrough: string; readonly captions: string; readonly media: string; readonly walkthroughTab: string; readonly screens: string; readonly photos: string; readonly chapters: string; readonly diagram: string; readonly asText: string; readonly talksTo: string; readonly calledBy: string; readonly diagramHint: string };
    readonly projectOverlay: string; readonly experienceOverlay: string; readonly serviceOverlay: string;
    readonly projectCta: string; readonly projectCursor: string; readonly projectVisualPrefix: string; readonly experienceCursor: string; readonly serviceCursor: string;
    readonly caseProgressAria: string; readonly usedIn: string; readonly experienceTechnologies: string;
    readonly capability: string; readonly discussProject: string;
    readonly experienceTimelineAria: string; readonly experienceScrollHint: string; readonly experienceExpand: string;
    readonly principleSelectorAria: string; readonly educationLabel: string;
    /** Shown as the end of an ongoing period ("Now"). */
    readonly present: string;
    /** Twelve short month names used in periods ("Jan" … "Dec"). */
    readonly months: readonly string[];
    /** Words for evidence levels ("Verified", "Self-reported", "Prototype"). */
    readonly evidence: { readonly verified: string; readonly author_reported: string; readonly prototype: string };
    readonly legendEvidence: string; readonly legendTagged: string; readonly allEvents: string;
    /** The skip link's words ("Skip to content"). */
    readonly skipToContent: string;
    readonly eventKinds: { readonly hackathon: string; readonly talk: string; readonly competition: string; readonly workshop: string; readonly other: string };
  };
};
export type Portfolio = Omit<PortfolioDocument, "projects" | "experience" | "education" | "technologies" | "resume" | "results"> & {
  readonly results: readonly PortfolioResult[];
  readonly resume: { readonly label: string; readonly href: string } | null;
  readonly technologies: readonly TechnologyGroup[];
  readonly projects: readonly PortfolioProject[];
  readonly experience: readonly Experience[];
  readonly education: readonly [EducationChapter, EducationChapter];
  /** The ongoing experience entry, if any. */
  readonly currentPosition: Experience | null;
};
