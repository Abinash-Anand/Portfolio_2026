import type { CSSProperties, MouseEvent } from "react";
import { useMotion } from "../engine/motion.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { Frame } from "../primitives/Frame.tsx";
import { CountUp } from "../primitives/CountUp.tsx";
import { Media } from "./Media.tsx";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import type { ProjectScenesProps } from "./ProjectScenes.tsx";

// One pinned, scrubbed scene per project (B02A). 0–25 %: the giant title slides in from the right while the framed
// cover rises 120 px and settles from 1.06; 25–60 %: outcome, stack and the key number are unmasked (full contrast,
// driven by --scene-progress in CSS) and the number counts up; 60–100 %: the frame shrinks toward the corner as the
// next project's scene follows. The rail fills with the scene. Phones: no pin, one card per project, film on top.
// Depth pass (2026-12-23): after landing, the title keeps drifting left and the frame keeps rising through the hold, the
// film or drawing moves the other way inside its frame (CSS, from --scene-progress), and the copy's rows unmask one
// after another, then lift at their own speeds as the frame shrinks away.

const pad = (value: number) => String(value).padStart(2, "0");
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export default function ProjectScenes({ projects, labels, length, actions }: ProjectScenesProps) {
  const m = useMotion();
  const total = pad(projects.length);
  return (
    <div className="project-scenes">
      {projects.map((project, index) => {
        const { metadata } = project;
        const payload = { item: project, index };
        const href = actions.href("onItemOpen", payload);
        const open = (event: MouseEvent<HTMLAnchorElement>) => {
          if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-scene")?.querySelector(".project-scene-title-text") ?? null);
          actions.link("onItemOpen", payload)(event);
        };
        const meta = [metadata.category, metadata.year, metadata.role].filter(Boolean).join(" · ");
        return (
          <article key={metadata.slug} className="project-scene pinned-track" data-pin-phone="off" style={{ "--pin-length": `${length}svh`, "--pin-length-phone": `${length}svh` } as CSSProperties} {...m.scene("pinned")}>
            <div className="project-scene-stage pinned-stage">
              <div className="project-scene-rail" aria-hidden="true"><span>{pad(index + 1)}</span><i /><span>{total}</span></div>
              <div className="project-scene-head">
                {meta && <p className="project-scene-meta">{meta}</p>}
                <p className="project-scene-count" aria-hidden="true">{pad(index + 1)} / {total}</p>
              </div>
              <span className="project-scene-ghost scroll-layer" {...m.layer({ x: "0:40, 1:-160" })} aria-hidden="true">{pad(index + 1)}</span>
              <h3 className="project-scene-title scroll-layer" {...m.layer({ x: "0:1100, .25:0, 1:-48", y: "0:0, .65:0, 1:-170" })}>
                <a href={href} onClick={open} data-cursor={labels.projectCursor}><span className="project-scene-title-text">{metadata.title}</span></a>
              </h3>
              <div className="project-scene-cover scroll-layer" {...m.layer({ y: "0:420, .25:0, .6:-36, 1:-260", scale: "0:1.45, .25:1, .6:1, 1:.62" })}>
                <Frame label={metadata.links?.find((link) => /^https?:/.test(link.href))?.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")}>
                  {metadata.media ? <Media media={metadata.media} decorative className="project-scene-media" /> : <span className="project-scene-drawing"><TechnicalVisual visual={project.visual} large /></span>}
                </Frame>
              </div>
              <div className="project-scene-copy">
                {metadata.outcome && <p className="project-scene-outcome">{metadata.outcome}</p>}
                {metadata.stack && metadata.stack.length > 0 && <ul className="project-scene-stack">{metadata.stack.slice(0, 6).map((item) => <li key={item}>{item}</li>)}</ul>}
                {metadata.result && <p className="project-scene-result"><b><CountUp value={metadata.result.value} /></b><span>{metadata.result.label}</span></p>}
                <div className="project-scene-actions">
                  <a className="project-scene-cta" href={href} onClick={open}>{labels.projectCta} <span aria-hidden="true">↗</span></a>
                  {/* Proof one click away for engineers: the project's code link, else its first external link (UI/UX pass). */}
                  {[...(metadata.links ?? []).filter((link) => /^https:/.test(link.href))].sort((a, b) => Number(/github\.com/.test(b.href)) - Number(/github\.com/.test(a.href))).slice(0, 1).map((link) => (
                    <a key={link.href} className="project-scene-link" href={link.href} target="_blank" rel="noreferrer">{link.label} <span aria-hidden="true">↗</span></a>
                  ))}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
