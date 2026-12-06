import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Project rows (the Projects page). Each row is a real link built from the node's `onItemOpen` navigate action; a plain
// click opens it in place, modified clicks open a new tab. Props here; the view (ProjectListView.tsx) loads on demand.

type Project = PortfolioProjectView;

/** A project with a written description (the case study's "next project" skips the others). */
export const hasProjectSummary = (project: Pick<Project, "metadata">) => Boolean(project.metadata.description?.trim());

const props = z.object({
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
  /** Vertical travel of each row's visual, cycled over the rows. */
  visualTravel: z.array(z.number().positive()).min(1),
});

export type ProjectListProps = BlockProps<z.infer<typeof props>>;

export const projectList = defineComponent({ props, component: lazyView<ProjectListProps>(() => import("./ProjectListView.tsx")), triggers: ["onItemOpen"] });
