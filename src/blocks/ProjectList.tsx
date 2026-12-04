import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";

// Project rows. Each row is a real link built from the node's `onItemOpen` navigate action; a plain click opens it in
// place, modified clicks open a new tab.

type Project = PortfolioProjectView;

export const hasProjectSummary = (project: Pick<Project, "metadata">) => Boolean(project.metadata.description?.trim());

const props = z.object({
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
});

function ProjectRow({ project, index, labels, actions }: { project: Project; index: number; labels: Portfolio["labels"]; actions: NodeActions }) {
  const m = useMotion();
  const payload = { item: project, index };
  const { metadata } = project;
  const categoryYear = [metadata.category, metadata.year].filter(Boolean).join(" · ");
  return (
    <a className={cx("project-row", m.reveal)} href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)} data-cursor={labels.projectCursor}>
      <span className="project-index" aria-hidden="true">0{index + 1}</span>
      <span className="project-copy"><span className="project-title">{metadata.title}</span>
        {categoryYear && <span className="project-meta">{categoryYear}</span>}
        {metadata.outcome && <span className="project-outcome">{metadata.outcome}</span>}
        {metadata.role && <span className="project-role">{metadata.role}</span>}
        {metadata.stack.length > 0 && <span className="project-stack">{metadata.stack.map((item) => <span className="project-stack-chip" key={item}>{item}</span>)}</span>}
      </span>
      {metadata.result && <span className="project-result"><b>{metadata.result.value}</b><span>{metadata.result.label}</span><span className="project-cta">{labels.projectCta} ↗</span></span>}
      {!metadata.result && <span className="project-result project-result-link"><span className="project-cta">{labels.projectCta} ↗</span></span>}
    </a>
  );
}

function ProjectList({ projects, labels, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const completeProjects = projects.filter(hasProjectSummary);
  return (
    <div className="project-list">
      {completeProjects.map((project, index) => (
        <div className="project-track" key={project.metadata.slug}>
          <ProjectRow project={project} index={index} labels={labels} actions={actions} />
        </div>
      ))}
    </div>
  );
}

export const projectList = defineComponent({ props, component: ProjectList, triggers: ["onItemOpen"] });
