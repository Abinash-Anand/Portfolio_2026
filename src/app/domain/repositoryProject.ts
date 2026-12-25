import type { MediaRef, DemoVideo, TechnicalVisualData, ProjectImplementation } from "./portfolioData.ts";
import type { ExistingProjectNarrative } from "./portfolioProject.ts";
import type { CaseStudy } from "./caseStudy.ts";

export type PortfolioLink = {
  readonly kind: "repository" | "demo" | "documentation" | "evidence" | "other"
  readonly label: string
  readonly href: string
}

export type EvidenceLevel = "verified" | "author_reported" | "prototype"
/** A highlight: plain text, or text with its evidence level and the discipline it proves (evidence matrix). */
export type Highlight = string | { readonly text: string; readonly evidence: EvidenceLevel; readonly discipline?: string }

export type RepositoryPortfolioMetadata = {
  readonly schemaVersion: 1
  readonly title?: string
  readonly summary?: string
  readonly category?: string
  readonly kicker?: string
  readonly role?: string
  readonly year?: string
  readonly outcome?: string
  readonly result?: { readonly value: string; readonly label: string }
  readonly tiers?: readonly ProjectTier[]
  readonly layers?: readonly ProjectLayer[]
  readonly principles?: readonly ProjectPrinciple[]
  readonly demo?: DemoVideo
  readonly media?: MediaRef
  readonly facts?: readonly ProjectFact[]
  readonly walkthroughChapters?: readonly WalkthroughChapter[]
  readonly screens?: readonly GalleryItem<MediaRef>[]
  readonly photos?: readonly GalleryItem<MediaRef>[]
  readonly stack?: readonly string[]
  readonly highlights?: readonly Highlight[]
  /** Discipline ids (content.disciplines) this project demonstrates. */
  readonly disciplines?: readonly string[]
  readonly order?: number
  readonly featured?: boolean
  readonly hidden?: boolean
  readonly links?: readonly PortfolioLink[]
  readonly caseStudy?: {
    readonly path: string
    readonly title?: string
    readonly summary?: string
  }
  readonly technicalVisuals?: readonly {
    readonly id: string
    readonly kind: "architecture-diagram" | "request-flow" | "data-flow" | "component-map" | "sequence-flow" | "deployment-topology" | "code-excerpt" | "terminal-excerpt" | "ui-evidence"
    readonly path: string
    readonly description: string
  }[]
  readonly visual?: TechnicalVisualData
  readonly narrative?: ExistingProjectNarrative
  readonly implementation?: ProjectImplementation
  readonly caseStudyContent?: CaseStudy
}

/** Architecture tier of a case study, top first (content.ts TierSchema). */
export type ProjectTier = { readonly name: string; readonly components: readonly { readonly label: string; readonly detail?: string; readonly layer?: string }[]; readonly link?: string; readonly infra?: boolean }
/** A layer chapter of a case study (content.ts LayerSchema). */
export type ProjectLayer = { readonly id: string; readonly name: string; readonly title: string; readonly what: string; readonly stack?: readonly string[]; readonly points?: readonly string[]; readonly code?: string }
/** A principle with where it was applied and the evidence (content.ts ProjectPrincipleSchema). */
export type ProjectPrinciple = { readonly statement: string; readonly where: string; readonly evidence: string }
/** A fact-sheet row on the case-study cover (content.ts ProjectFactSchema). */
export type ProjectFact = { readonly label: string; readonly value: string }
/** A walkthrough chapter: start in seconds and its name (content.ts WalkthroughChapterSchema). */
export type WalkthroughChapter = { readonly at: number; readonly label: string }
/** A screenshot or photo in the media stage (content.ts GalleryItemSchema). */
export type GalleryItem<Media> = { readonly media: Media; readonly caption?: string }
