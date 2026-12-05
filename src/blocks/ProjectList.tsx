import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { FloatingPreview, useFloatingPreview } from "./FloatingPreview.tsx";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { Media } from "./Media.tsx";

// Project rows. Each row is a real link built from the node's `onItemOpen` navigate action; a plain click opens it in
// place, modified clicks open a new tab.

type Project = PortfolioProjectView;

export const hasProjectSummary = (project: Pick<Project, "metadata">) => Boolean(project.metadata.description?.trim());

const props = z.object({
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
  /** How many stack chips a row shows (the first ones in the project's stack). */
  stackLimit: z.number().int().min(1).max(12).optional(),
});

type PreviewHandlers = ReturnType<ReturnType<typeof useFloatingPreview>["handlers"]>;

function ProjectRow({ project, index, labels, actions, preview, stackLimit }: { project: Project; index: number; labels: Portfolio["labels"]; actions: NodeActions; preview?: PreviewHandlers; stackLimit?: number }) {
  const m = useMotion();
  const payload = { item: project, index };
  const { metadata } = project;
  const categoryYear = [metadata.category, metadata.year].filter(Boolean).join(" · ");
  return (
    <a className={cx("project-row", m.reveal)} href={actions.href("onItemOpen", payload)} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) rememberSharedTitle(event.currentTarget.querySelector(".project-title")); actions.link("onItemOpen", payload)(event); }} data-cursor={labels.projectCursor} {...preview}>
      <span className="project-index" aria-hidden="true">0{index + 1}</span>
      <span className="project-copy"><span className="project-title">{metadata.title}</span>
        {categoryYear && <span className="project-meta">{categoryYear}</span>}
        {metadata.outcome && <span className="project-outcome">{metadata.outcome}</span>}
        {metadata.role && <span className="project-role">{metadata.role}</span>}
        {metadata.stack.length > 0 && <span className="project-stack">{metadata.stack.slice(0, stackLimit).map((item) => <span className="project-stack-chip" key={item}>{item}</span>)}</span>}
      </span>
      {metadata.result && <span className="project-result"><b>{metadata.result.value}</b><span>{metadata.result.label}</span><span className="project-cta">{labels.projectCta} ↗</span></span>}
      {!metadata.result && <span className="project-result project-result-link"><span className="project-cta">{labels.projectCta} ↗</span></span>}
    </a>
  );
}

/** The preview shows what the row does not: the project's cover image and architecture tiers. */
function ProjectPreview({ project, labels }: { project: Project; labels: Portfolio["labels"] }) {
  return (
    <>
      {project.metadata.media && <Media media={project.metadata.media} eager className="preview-media" />}
      {project.metadata.tiers && project.metadata.tiers.length > 0 && <ol className="preview-tiers">
        {project.metadata.tiers.map((tier) => (
          <li key={tier.name} className={cx("preview-tier", tier.infra && "preview-tier-infra")}>
            <span className="preview-tier-name">{tier.name}</span>
            <span className="preview-tier-parts">{tier.components.map((component) => component.label).join(" · ")}</span>
          </li>
        ))}
      </ol>}
      <p className="preview-foot"><span>{project.metadata.title}</span><span>{labels.projectCta} ↗</span></p>
    </>
  );
}

function ProjectList({ projects, labels, stackLimit, actions }: BlockProps<z.infer<typeof props>>) {
  const completeProjects = projects.filter(hasProjectSummary);
  const { open, handlers } = useFloatingPreview();
  const active = open && completeProjects.find((project) => project.metadata.slug === open.key);
  return (
    <div className="project-list">
      {completeProjects.map((project, index) => (
        <div className="project-track" key={project.metadata.slug}>
          <ProjectRow project={project} index={index} labels={labels} actions={actions} stackLimit={stackLimit} preview={project.metadata.tiers?.length || project.metadata.media ? handlers(project.metadata.slug) : undefined} />
        </div>
      ))}
      {active && <FloatingPreview open={open}><ProjectPreview project={active} labels={labels} /></FloatingPreview>}
    </div>
  );
}

export const projectList = defineComponent({ props, component: ProjectList, triggers: ["onItemOpen"] });
