import { lazy, Suspense } from "react";
import { z } from "zod";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";

// An event's page over the Field log. Its view (EventDetailView.tsx) loads on demand, like the case study.

const props = z.object({
  event: entity<PortfolioEvent>(),
  events: entities<PortfolioEvent>().optional(),
  projects: entities<PortfolioProjectView>().optional(),
  labels: entity<Portfolio["labels"]>(),
  /** Accessible name of the pause button on an ambient cover video; without it the video shows browser controls (an older published site.json). */
  videoPause: z.string().min(1).optional(),
});

const View = lazy(() => import("./EventDetailView.tsx"));

function EventDetailBlock(blockProps: BlockProps<z.infer<typeof props>>) {
  return <Suspense fallback={null}><View {...blockProps} /></Suspense>;
}

export const eventDetail = defineComponent({ props, component: EventDetailBlock, triggers: ["onProjectOpen", "onNextOpen"] });
