import type { RepositoryPortfolioMetadata } from "../domain/repositoryProject.ts";
import type { TechnicalVisualData } from "../domain/portfolioData.ts";
import { ProjectMetadataSchema, TechnicalVisualSchema, parseWith } from "../../schema/content.ts";

// Project metadata contract; the rules live in the shared Zod schema (src/schema/content.ts).
export const validateTechnicalVisual = (value: unknown, source: string): TechnicalVisualData => parseWith(TechnicalVisualSchema, value, source) as TechnicalVisualData;
export const validatePortfolioMetadata = (value: unknown, source: string): RepositoryPortfolioMetadata => parseWith(ProjectMetadataSchema, value, source) as unknown as RepositoryPortfolioMetadata;
