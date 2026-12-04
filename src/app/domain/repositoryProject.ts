import type { TechnicalVisualData, ProjectImplementation } from "./portfolioData.ts";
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
