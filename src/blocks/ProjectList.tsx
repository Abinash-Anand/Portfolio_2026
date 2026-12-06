import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { FloatingPreview, PreviewBody, useFloatingPreview } from "./FloatingPreview.tsx";

// Project rows. Each row is a real link built from the node's `onItemOpen` navigate action; a plain click opens it in
// place, modified clicks open a new tab.

type Project = PortfolioProjectView;

/** A project with a written description (the case study's "next project" skips the others). */
export const hasProjectSummary = (project: Pick<Project, "metadata">) => Boolean(project.metadata.description?.trim());

const props = z.object({
  projects: entities<Project>(),
  labels: entity<Portfolio["labels"]>(),
  /** Vertical travel of each row's visual, cycled over the rows. */
  visualTravel: z.array(z.number().positive()).min(1),
});

function ProjectRow({ project, index, travel, labels, actions, preview }: { project: Project; index: number; travel: number; labels: Portfolio["labels"]; actions: NodeActions; preview: ReturnType<ReturnType<typeof useFloatingPreview>["handlers"]> }) {
  const m = useMotion();
  const payload = { item: project, index };
  return (
    <a className={cx("project-row", m.reveal)} href={actions.href("onItemOpen", payload)} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) rememberSharedTitle(event.currentTarget.querySelector(".project-title")); actions.link("onItemOpen", payload)(event); }} data-cursor={labels.projectCursor} {...preview}>
      <span className="project-index scroll-layer" {...m.layer({ y: "8,0,-10", opacity: "1,1,1", damping: "0.14" })}>0{index + 1}</span>
      <span className="project-copy scroll-layer" {...m.layer({ y: "16,0,-14", opacity: "1,1,1", damping: "0.2", phase: "-0.015" })}><span className="project-title">{project.metadata.title}</span>{project.metadata.description && <span className="project-description">{project.metadata.description}</span>}<span className="project-cta">{`${labels.projectCta} `}<b>↗</b></span></span>
      <span className="project-meta scroll-layer" {...m.layer({ y: "10,0,-12", opacity: "1,1,1", damping: "0.17", phase: "-0.03" })}>{project.metadata.category && <span>{project.metadata.category}</span>}{project.metadata.year && <span>{project.metadata.year}</span>}</span>
      <span className="project-visual">
        <span className="project-visual-backdrop scroll-layer" {...m.layer({ y: `${-travel * 0.35},0,${travel * 0.35}`, scale: "1.08,1.04,1.08", damping: "0.14" })} aria-hidden="true" />
        <span className="project-art-layer scroll-layer" {...m.layer({ y: `${travel},0,${-travel}`, x: "22,0,-18", scale: "1.1,1.04,1.1", rotate: "-1,0,1", damping: "0.16", phone: "0.6" })}><TechnicalVisual visual={project.visual} /></span>
        <span className="project-overlay scroll-layer" {...m.layer({ y: `${travel * 1.35},0,${-travel * 1.35}`, x: "-18,0,24", opacity: "0.15,0.55,0.12", damping: "0.14" })} aria-hidden="true"><i /><b>{labels.projectVisualPrefix}{index + 1}</b></span>
      </span>
    </a>
  );
}

// Hovering or focusing a row shows the preview card (B10, M1.8): the project's cover, its outcome and its key number.
function ProjectList({ projects, labels, visualTravel, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const { open, handlers } = useFloatingPreview();
  const active = open && projects.find((project) => project.metadata.slug === open.key);
  return (
    <div className="project-list">
      {projects.map((project, index) => (
        <div className="project-track" {...m.scene()} key={project.metadata.slug}>
          <ProjectRow project={project} index={index} travel={visualTravel[index % visualTravel.length]!} labels={labels} actions={actions} preview={handlers(project.metadata.slug)} />
        </div>
      ))}
      {active && (
        <FloatingPreview open={open}>
          <PreviewBody media={active.metadata.media} line={active.metadata.outcome ?? active.metadata.description} fact={active.metadata.result && `${active.metadata.result.value} ${active.metadata.result.label}`} />
        </FloatingPreview>
      )}
    </div>
  );
}

export const projectList = defineComponent({ props, component: ProjectList, triggers: ["onItemOpen"] });
