import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { useMotion } from "../engine/motion.ts";

type Project = Portfolio["projects"][number];

const person = entity<Portfolio["person"]>();
const editorialProps = z.strictObject({
  anchor: text,
  person,
  scrollCue: z.strictObject({ label: text, section: text }),
});
const indexProps = z.strictObject({
  variant: z.literal("index"),
  anchor: text,
  person,
  contact: entity<Portfolio["contact"]>(),
  projects: entities<Project>(),
  resume: z.union([z.strictObject({ label: text, href: text }), z.null()]),
  selectedWorkLabel: text,
  seeProjectsLabel: text,
  /** Accepted for home pages stored before F.2 (dashboard documents); rows no longer carry a separate link label. */
  openProjectLabel: text.optional(),
});
const heroProps = z.union([indexProps, editorialProps]);

export function featuredHeroProjects(projects: readonly Project[]): readonly Project[] {
  return projects.filter((project) => project.metadata.featured && project.metadata.description?.trim() && project.metadata.outcome?.trim() && project.metadata.result).slice(0, 3);
}

function EditorialHero({ anchor, person: profile, scrollCue }: BlockProps<z.infer<typeof editorialProps>>) {
  const m = useMotion();
  return (
    <section className="hero" id={anchor} {...m.scene("visible")}>
      <div className="hero-sticky">
        <div className="hero-grid scroll-layer" {...m.layer({ y: "-45,0,85", scale: "1.025,1,0.99", opacity: "0.85,1,0.78", damping: "0.13" })} aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-eyebrow scroll-layer" {...m.layer({ y: "0,0,-18", opacity: "1,1,0.4", damping: "0.14", phase: "-0.005" })}>{profile.role}</p>
          <h1 className="hero-title scroll-layer type-parallax" {...m.layer({ y: "0,0,-48", opacity: "1,1,0.3", damping: "0.15", phase: "-0.015" })}>
            {profile.statement.split("\n").map((line) => <span key={line}>{line}</span>)}
          </h1>
          <p className="hero-summary scroll-layer" {...m.layer({ y: "0,0,-60", opacity: "1,1,0.25", damping: "0.2", phase: "-0.03" })}>{profile.summary}</p>
        </div>
        <div className="hero-portrait-zone">
          <div className="hero-portrait">
            <span className="hero-portrait-plate hero-portrait-plate-top scroll-layer" {...m.layer({ y: "-16,0,22", opacity: "1,1,0.55", damping: "0.14" })} aria-hidden="true" />
            <span className="hero-portrait-plate hero-portrait-plate-bottom scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "1,1,0.55", damping: "0.145", phase: "0.02" })} aria-hidden="true" />
            <img className="hero-portrait-image scroll-layer" {...m.layer({ y: "-30,0,38", opacity: "1,1,0.5", pointer: "8", damping: "0.16" })} src={profile.portrait} alt={profile.name} />
          </div>
          <div className="hero-meta scroll-layer" {...m.layer({ y: "0,0,-24", opacity: "1,1,0.4", damping: "0.18", phase: "0.015" })}>
            <span className="hero-meta-location">{profile.location}</span>
            <span className="hero-meta-connector" aria-hidden="true" />
            <span className="hero-meta-name">{profile.name}</span>
            <span className="hero-meta-rule" aria-hidden="true" />
            <span className="hero-meta-role">{profile.role}</span>
          </div>
        </div>
        <a className="scroll-cue scroll-layer" {...m.layer({ y: "-10,0,-110", opacity: "1,1,0", damping: "0.14", phase: "0.03" })} href={`#${scrollCue.section}`}><span>{scrollCue.label}</span><span>↓</span></a>
      </div>
    </section>
  );
}

function IndexHero({ anchor, person: profile, contact, projects, resume, selectedWorkLabel, seeProjectsLabel, actions }: BlockProps<z.infer<typeof indexProps>>) {
  const featured = featuredHeroProjects(projects);
  return (
    <section className="hero-index" id={anchor}>
      <div className="hero-index-grid">
        <div className="hero-index-main">
          <p className="hero-index-eyebrow">{[profile.name, profile.role, profile.location].filter(Boolean).join(" · ")}</p>
          <h1 className="hero-index-title">{profile.statement}</h1>
          <p className="hero-index-facts">{profile.summary} <span className="hero-index-availability">{contact.availability}</span></p>
          <div className="hero-index-actions">
            <a className="hero-index-action hero-index-action-primary" href={actions.href("onProjects")} onClick={actions.link("onProjects")}>{seeProjectsLabel}</a>
            {resume && <a className="hero-index-action" href={resume.href} download>{resume.label}</a>}
          </div>
        </div>
        <aside className="hero-index-aside" aria-label={selectedWorkLabel}>
          <img className="hero-index-portrait" src={profile.portrait} alt={profile.name} />
          <h2 className="hero-index-work-label">{selectedWorkLabel}</h2>
          <ol className="hero-index-projects">
            {featured.map((project, index) => {
              const payload = { item: project, index };
              const result = project.metadata.result!;
              return (
                <li key={project.metadata.slug}>
                  <a className="hero-index-project" href={actions.href("onProjectOpen", payload)} onClick={actions.link("onProjectOpen", payload)}>
                    <span className="hero-index-project-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    <span className="hero-index-project-copy"><b>{project.metadata.title}</b><span>{project.metadata.outcome}</span></span>
                    <span className="hero-index-project-result"><b>{result.value}</b><span>{result.label}</span></span>
                  </a>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </section>
  );
}

function Hero(props: BlockProps<z.infer<typeof heroProps>>) {
  if ((props as { variant?: string }).variant === "index") return <IndexHero {...props as BlockProps<z.infer<typeof indexProps>>} />;
  return <EditorialHero {...props as BlockProps<z.infer<typeof editorialProps>>} />;
}

export const hero = defineComponent({ props: heroProps, component: Hero, triggers: ["onProjects", "onProjectOpen"] });
