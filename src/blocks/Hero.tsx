import type { CSSProperties } from "react";
import { z } from "zod";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import type { NodeActions } from "../engine/actions.ts";
import { useMotion } from "../engine/motion.ts";
import { featuredHeroProjects } from "./featuredProjects.ts";

type Project = Portfolio["projects"][number];
type Experience = Portfolio["experience"][number];

const person = entity<Portfolio["person"]>();
const editorialProps = z.strictObject({
  anchor: text,
  person,
  scrollCue: z.strictObject({ label: text, section: text }),
  /** Availability and the call booking under the summary (UI/UX pass, 2026-12-07). Optional for stored pages. */
  contact: entity<Portfolio["contact"]>().optional(),
  /** "See the work": scrolls to a section. Optional for stored pages. */
  workCta: z.strictObject({ label: text, section: text }).optional(),
  /** Cinematic camera push (2026-12-23): the outline word that slides behind the stage, and the line the dark iris
   * opens onto (desktop, motion allowed). Optional for stored pages. */
  ghostWord: text.optional(),
  irisTitle: text.optional(),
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
/** Cinematic full-bleed hero (2026-12-23, owner chose design B of the hero mockups): the black-and-white atrium photo
 * fills the screen, the statement sits in its dark upper left, the summary and three sourced results at the lower
 * right. Additive: the editorial and index heroes stay registered. */
const cinematicProps = z.strictObject({
  variant: z.literal("cinematic"),
  anchor: text,
  person,
  photo: z.strictObject({ src: text, srcPhone: text.optional(), alt: text }),
  scrollCue: z.strictObject({ label: text, section: text }),
  contact: entity<Portfolio["contact"]>().optional(),
  workCta: z.strictObject({ label: text, section: text }).optional(),
  resume: z.union([z.strictObject({ label: text, href: text }), z.null()]).optional(),
  results: entities<PortfolioResult>().optional(),
  projects: entities<Project>().optional(),
  experience: entities<Experience>().optional(),
  resultLimit: z.number().int().min(1).max(4).optional(),
  resultsLabel: text.optional(),
  irisTitle: text.optional(),
});
const heroProps = z.union([indexProps, cinematicProps, editorialProps]);

export { featuredHeroProjects } from "./featuredProjects.ts";

// The editorial hero (B01, makeoverTaskList.md M2.1): a pinned, scrubbed scene 180 svh long (src/primitives/PinnedScene.tsx
// markup: the engine reads it the same way). The statement's lines rise in turn on arrival; 20–60 % of the pin the
// portrait separates from its plates (plates 0.6×, portrait 1.15×, 40 px apart) while the grid drifts back; 60–100 %
// the stage settles to 0.92 and darkens a little as the Products sheet rises over it. Depth pass (2026-12-23): from 20 %
// the copy peels away in layers (eyebrow and the top line fastest, each line below a little slower, the summary and
// actions slowest), so the headline fans open as it leaves; the grid sinks further back and the portrait lifts more. Phones keep the stacked layout
// without the pin (it is taller than one screen there); the same layers still move.
function EditorialHero({ anchor, person: profile, scrollCue, contact, workCta, ghostWord, irisTitle, actions }: BlockProps<z.infer<typeof editorialProps>>) {
  const m = useMotion();
  // Cinematic pass (2026-12-23, owner request): a longer pin gives the camera push room (desktop only; phones unchanged).
  const style = { "--pin-length": "260svh", "--pin-length-phone": "120svh" } as CSSProperties;
  return (
    <section className="hero pinned-track" id={anchor} data-pin-phone="off" style={style} {...m.scene("pinned")}>
      <div className="hero-sticky pinned-stage">
        <div className="hero-stage scroll-layer" {...m.layer({ scale: "0:1, .6:1, 1:.92", damping: "1" })}>
          <div className="hero-grid scroll-layer" {...m.layer({ y: "0:0, .2:0, .6:-70, 1:-110", scale: "0:1, .2:1, .6:.94, 1:.9", damping: "0.13", phone: "0.6" })} aria-hidden="true" />
          {ghostWord && <span className="hero-ghost" aria-hidden="true">{ghostWord}</span>}
          <div className="hero-copy">
            <p className="hero-eyebrow scroll-layer" {...m.layer({ y: "0:0, .2:0, 1:-60" })}>{profile.role}</p>
            <h1 className="hero-title type-parallax" style={{ "--hero-chars": Math.max(8, ...profile.statement.split("\n").map((line) => line.trim().length)) } as CSSProperties}>
              {profile.statement.split("\n").map((line, index) => <span key={line} className="hero-line scroll-layer" style={{ "--i": index } as CSSProperties} {...m.layer({ y: `0:0, .2:0, 1:${-Math.max(16, 56 - index * 12)}` })}><span>{line}</span></span>)}
            </h1>
            <p className="hero-summary scroll-layer" {...m.layer({ y: "0:0, .2:0, 1:-22" })}>{profile.summary}</p>
            {(workCta || contact) && (
              <div className="hero-actions scroll-layer" {...m.layer({ y: "0:0, .2:0, 1:-12" })}>
                {contact && <p className="hero-status"><i aria-hidden="true" />{contact.availability}</p>}
                <div className="hero-actions-row">
                  {workCta && <a className="hero-action hero-action-primary" href={`#${workCta.section}`}>{workCta.label} <span aria-hidden="true">↓</span></a>}
                  {contact?.calendly && contact.booking && <a className="hero-action" href={contact.calendly} target="_blank" rel="noreferrer" onClick={() => actions.emit("onBookingClick")}>{contact.booking.label} <span aria-hidden="true">↗</span></a>}
                </div>
              </div>
            )}
          </div>
          <div className="hero-portrait-zone">
            <div className="hero-portrait">
              <span className="hero-portrait-plate hero-portrait-plate-top scroll-layer" {...m.layer({ x: "0:0, .2:0, .6:-20, 1:-20", y: "0:0, .2:0, .6:-24, 1:-24", damping: "0.14" })} aria-hidden="true" />
              <span className="hero-portrait-plate hero-portrait-plate-bottom scroll-layer" {...m.layer({ x: "0:0, .2:0, .6:-20, 1:-20", y: "0:0, .2:0, .6:-24, 1:-24", damping: "0.145" })} aria-hidden="true" />
              <img className="hero-portrait-image scroll-layer" {...m.layer({ x: "0:0, .2:0, .6:24, 1:28", y: "0:0, .2:0, .6:-46, 1:-60", pointer: "14", damping: "0.16", phone: "1" })} src={profile.portrait} alt={profile.name} />
            </div>
            <div className="hero-meta scroll-layer" {...m.layer({ y: "0:0, .2:0, 1:-40" })}>
              <span className="hero-meta-location">{profile.location}</span>
              <span className="hero-meta-connector" aria-hidden="true" />
              <span className="hero-meta-name">{profile.name}</span>
              <span className="hero-meta-rule" aria-hidden="true" />
              <span className="hero-meta-role">{profile.role}</span>
            </div>
          </div>
          <a className="scroll-cue scroll-layer" {...m.layer({ opacity: "0:1, .15:1, .3:0, 1:0" })} href={`#${scrollCue.section}`}><span>{scrollCue.label}</span><span>↓</span></a>
          <span className="hero-shade scroll-layer" {...m.layer({ opacity: "0:0, .6:0, 1:1" })} aria-hidden="true" />
          {irisTitle && <div className="hero-iris" aria-hidden="true"><p>{irisTitle}</p></div>}
        </div>
      </div>
    </section>
  );
}

/** A result with the name of what it came from (a shown project's title, an experience entry's company); results whose
 * source is not shown are left out. */
function sourcedResults(results: readonly PortfolioResult[], projects: readonly Project[], experience: readonly Experience[], limit: number) {
  return results.flatMap((result) => {
    const source = result.source.kind === "project"
      ? projects.find((item) => item.metadata.slug === result.source.id)?.metadata.title
      : experience.find((item) => item.id === result.source.id)?.company;
    return source ? [{ ...result, source }] : [];
  }).slice(0, limit);
}

// The cinematic hero (design B): pinned like the editorial hero. Desktop with motion allowed: the photo pushes in slowly,
// the statement lines lift away in turn, the proof column sinks and fades, and from 60 % the dark iris opens onto the
// Products line (index.css, "The camera moves"). Phones and reduced motion: a still, full-bleed first screen with the
// proof below it on dark.
function CinematicHero({ anchor, person: profile, photo, scrollCue, contact, workCta, resume, results = [], projects = [], experience = [], resultLimit = 3, resultsLabel, irisTitle, actions }: BlockProps<z.infer<typeof cinematicProps>>) {
  const m = useMotion();
  const style = { "--pin-length": "220svh", "--pin-length-phone": "100svh" } as CSSProperties;
  const shown = sourcedResults(results, projects, experience, resultLimit);
  return (
    <section className="hero hero-cine pinned-track" id={anchor} data-pin-phone="off" style={style} {...m.scene("pinned")}>
      <div className="hero-sticky pinned-stage">
        <div className="hero-cine-stage">
          <div className="hero-cine-frame">
            <picture>
              {photo.srcPhone && <source media="(max-width: 800px)" srcSet={photo.srcPhone} />}
              <img className="hero-cine-photo scroll-layer" {...m.layer({ y: "0:0, 1:48", damping: "0.16", phone: "1" })} src={photo.src} alt={photo.alt} fetchPriority="high" />
            </picture>
            <span className="hero-cine-veil" aria-hidden="true" />
            <div className="hero-cine-copy">
              <p className="hero-cine-eyebrow"><i aria-hidden="true" />{[profile.role, contact?.availability].filter(Boolean).join(" · ")}</p>
              <h1 className="hero-cine-title">
                {profile.statement.split("\n").map((line, index) => <span key={line} className="hero-line hero-cine-line" style={{ "--i": index } as CSSProperties}><span>{line}</span> </span>)}
              </h1>
              {/* What the owner is looking for (website audit 2026-12-31), on the first screen. */}
              {contact?.facts && contact.facts.length > 0 && <dl className="facts hero-cine-facts">{contact.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
              <div className="hero-actions-row hero-cine-actions">
                {workCta && <a className="hero-action hero-action-primary" href={`#${workCta.section}`}>{workCta.label} <span aria-hidden="true">↓</span></a>}
                {resume && <a className="hero-action" href={resume.href} download>{resume.label} <span aria-hidden="true">↗</span></a>}
                {contact?.calendly && contact.booking && <a className="hero-action" href={contact.calendly} target="_blank" rel="noreferrer" onClick={() => actions.emit("onBookingClick")}>{contact.booking.label} <span aria-hidden="true">↗</span></a>}
              </div>
            </div>
          </div>
          <div className="hero-cine-proof">
            <p className="hero-cine-summary">{profile.summary}</p>
            {shown.length > 0 && (
              <ul className="hero-cine-results" aria-label={resultsLabel}>
                {shown.map((result, index) => <li key={`${result.source}:${index}`}><b>{result.value}</b><span>{result.label}<small>{result.source}</small></span></li>)}
              </ul>
            )}
          </div>
          <a className="scroll-cue hero-cine-cue" href={`#${scrollCue.section}`}><span>{scrollCue.label}</span><span>↓</span></a>
          {irisTitle && <div className="hero-iris" aria-hidden="true"><p>{irisTitle}</p></div>}
        </div>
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
  const variant = (props as { variant?: string }).variant;
  if (variant === "index") return <IndexHero {...props as BlockProps<z.infer<typeof indexProps>>} />;
  if (variant === "cinematic") return <CinematicHero {...props as BlockProps<z.infer<typeof cinematicProps>>} />;
  return <EditorialHero {...props as BlockProps<z.infer<typeof editorialProps>>} />;
}

export const hero = defineComponent({ props: heroProps, component: Hero, triggers: ["onProjects", "onProjectOpen", "onBookingClick"] });
