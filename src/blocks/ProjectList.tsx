import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { TechnicalVisual } from "./TechnicalVisual.tsx";

// Project rows. Each row is a real link built from the node's `onItemOpen` navigate action; a plain click opens it in
// place, modified clicks open a new tab.

type Project = PortfolioProjectView;

export const hasProjectSummary = (project: Pick<Project, "metadata">) => Boolean(project.metadata.description?.trim());

const props = z.object({
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
  /** Vertical travel of each row's visual, cycled over the rows. */
  visualTravel: z.array(z.number().positive()).min(1),
});

function ProjectRow({ project, index, travel, labels, actions }: { project: Project; index: number; travel: number; labels: Portfolio["labels"]; actions: NodeActions }) {
  const m = useMotion();
  const payload = { item: project, index };
  return (
    <a className={cx("project-row", m.reveal)} href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)} data-cursor={labels.projectCursor}>
      <span className="project-index scroll-layer" {...m.layer({ y: "8,0,-10", opacity: "1,1,1", damping: "0.14" })}>0{index + 1}</span>
      <span className="project-copy scroll-layer" {...m.layer({ y: "16,0,-14", opacity: "1,1,1", damping: "0.2", phase: "-0.015" })}><span className="project-title">{project.metadata.title}</span>{project.metadata.description && <span className="project-description">{project.metadata.description}</span>}<span className="project-cta">{`${labels.projectCta} `}<b>↗</b></span></span>
      <span className="project-meta scroll-layer" {...m.layer({ y: "10,0,-12", opacity: "1,1,1", damping: "0.17", phase: "-0.03" })}>{project.metadata.category && <span>{project.metadata.category}</span>}{project.metadata.year && <span>{project.metadata.year}</span>}</span>
      <span className="project-visual">
        <span className="project-visual-backdrop scroll-layer" {...m.layer({ y: `${-travel * 0.35},0,${travel * 0.35}`, scale: "1.08,1.04,1.08", damping: "0.14" })} aria-hidden="true" />
        <span className="project-art-layer scroll-layer" {...m.layer({ y: `${travel},0,${-travel}`, x: "22,0,-18", scale: "1.1,1.04,1.1", rotate: "-1,0,1", damping: "0.16" })}><TechnicalVisual visual={project.visual} /></span>
        <span className="project-overlay scroll-layer" {...m.layer({ y: `${travel * 1.35},0,${-travel * 1.35}`, x: "-18,0,24", opacity: "0.15,0.55,0.12", damping: "0.14" })} aria-hidden="true"><i /><b>{labels.projectVisualPrefix}{index + 1}</b></span>
      </span>
    </a>
  );
}

function ProjectList({ projects, labels, visualTravel, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const completeProjects = projects.filter(hasProjectSummary);
  return (
    <div className="project-list">
      {completeProjects.map((project, index) => (
        <div className="project-track" {...m.scene()} key={project.metadata.slug}>
          <ProjectRow project={project} index={index} travel={visualTravel[index % visualTravel.length]!} labels={labels} actions={actions} />
        </div>
      ))}
    </div>
  );
}

export const projectList = defineComponent({ props, component: ProjectList, triggers: ["onItemOpen"] });
