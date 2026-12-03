import type { CaseStudy } from "../domain/caseStudy.ts";
import type { ProjectImplementation } from "../domain/portfolioData.ts";
import type { ExistingProjectNarrative } from "../domain/portfolioProject.ts";
import { CaseStudySchema, ImplementationSchema, NarrativeSchema, parseWith } from "../../schema/content.ts";

// Case-study content contract; the rules live in the shared Zod schema (src/schema/content.ts).
export const validateCaseStudy = (value: unknown, source: string): CaseStudy => parseWith(CaseStudySchema, value, source) as unknown as CaseStudy;
export const validateNarrative = (value: unknown, source: string): ExistingProjectNarrative => parseWith(NarrativeSchema, value, source);
export const validateImplementation = (value: unknown, source: string): ProjectImplementation => parseWith(ImplementationSchema, value, source);
