import type { CaseStudy } from "./caseStudy.ts";
import type { DemoVideo, MediaRef, MediaView, TechnicalVisualData, ProjectImplementation } from "./portfolioData.ts";
import type { EvidenceLevel, GalleryItem, ProjectFact, ProjectLayer, ProjectPrinciple, ProjectTier, RepositoryPortfolioMetadata, WalkthroughChapter } from "./repositoryProject.ts";

export type PortfolioProjectMetadata = {
  readonly slug: string;
  readonly title: string;
  readonly year?: string;
  readonly category?: string;
  readonly stack: readonly string[];
  readonly description?: string;
  readonly role?: string;
  readonly kicker?: string;
  readonly outcome?: string;
  readonly result?: { readonly value: string; readonly label: string };
  readonly tiers?: readonly ProjectTier[];
  readonly layers?: readonly ProjectLayer[];
  readonly principles?: readonly ProjectPrinciple[];
  readonly media?: MediaView;
  readonly demo?: DemoVideo;
  readonly facts?: readonly ProjectFact[];
  readonly walkthroughChapters?: readonly WalkthroughChapter[];
  /** As stored: the media component turns an uploaded image into its /media/ path. */
  readonly screens?: readonly GalleryItem<MediaRef>[];
  readonly photos?: readonly GalleryItem<MediaRef>[];
  readonly highlights?: readonly string[];
  /** The highlights with their evidence level and discipline (plain-text highlights have neither). */
  readonly evidence: readonly { readonly text: string; readonly evidence?: EvidenceLevel; readonly discipline?: string }[];
  readonly disciplines: readonly string[];
  readonly order?: number;
  readonly featured?: boolean;
  readonly hidden?: boolean;
  readonly links?: RepositoryPortfolioMetadata["links"];
  readonly caseStudyReference?: RepositoryPortfolioMetadata["caseStudy"];
  readonly technicalVisualReferences?: RepositoryPortfolioMetadata["technicalVisuals"];
  readonly repositoryUrl?: string;
  readonly liveUrl?: string;
};

export type ExistingProjectNarrative = {
  readonly problem: string;
  readonly constraints: string;
  readonly decision: string;
  readonly result: string;
  readonly architecture: readonly string[];
};

/** Normalized narrative: an unauthored field stays absent and renders nothing, never a placeholder word. */
export type ProjectNarrativeView = Partial<Omit<ExistingProjectNarrative, "architecture">> & {
  readonly architecture: readonly string[];
};

export type PortfolioProject = {
  readonly metadata: PortfolioProjectMetadata;
  readonly narrative: ProjectNarrativeView;
  readonly caseStudy?: CaseStudy;
  readonly visual: TechnicalVisualData;
  readonly implementation: ProjectImplementation;
};
