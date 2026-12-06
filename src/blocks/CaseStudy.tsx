import { lazy, Suspense } from "react";
import { z } from "zod";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";

// The case study block. Its view (CaseStudyView.tsx) is a separate chunk: it loads when a case study opens, and is
// fetched while the browser is idle so opening one stays instant. Keeps the first page load within its JS budget.

const props = z.object({
  project: entity<PortfolioProjectView>(),
  detail: entity<Portfolio["projectDetail"]>(),
  labels: entity<Portfolio["labels"]>(),
  projects: entities<PortfolioProjectView>().optional(),
  results: entities<PortfolioResult>().optional(),
  /** Accessible name of the pause button on an ambient cover video; without it the video shows browser controls (an older published site.json). */
  videoPause: z.string().min(1).optional(),
});

const load = () => import("./CaseStudyView.tsx");
const View = lazy(load);
if (typeof window !== "undefined" && "requestIdleCallback" in window) requestIdleCallback(() => { void load(); });

function CaseStudyBlock(blockProps: BlockProps<z.infer<typeof props>>) {
  return <Suspense fallback={null}><View {...blockProps} /></Suspense>;
}

export const caseStudy = defineComponent({ props, component: CaseStudyBlock, triggers: ["onNextOpen"] });
