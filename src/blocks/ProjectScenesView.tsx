import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import { useMotion } from "../engine/motion.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { Frame } from "../primitives/Frame.tsx";
import { CountUp } from "../primitives/CountUp.tsx";
import { Media } from "./Media.tsx";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import type { ProjectScenesProps } from "./ProjectScenes.tsx";
import { ProjectCurve } from "./ProjectCurveView.tsx";

// One pinned, scrubbed scene per project (B02A). 0–25 %: the giant title slides in from the right while the framed
// cover rises 120 px and settles from 1.06; 25–60 %: outcome, stack and the key number are unmasked (full contrast,
// driven by --scene-progress in CSS) and the number counts up; 60–100 %: the frame shrinks toward the corner as the
// next project's scene follows. The rail fills with the scene. Phones: no pin, one card per project, film on top.
// Depth pass (2026-12-23): after landing, the title keeps drifting left and the frame keeps rising through the hold, the
// film or drawing moves the other way inside its frame (CSS, from --scene-progress), and the copy's rows unmask one
// after another, then lift at their own speeds as the frame shrinks away.

const pad = (value: number) => String(value).padStart(2, "0");
const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

// Dolly (cinematic pass, 2026-12-23; the owner's approved prototype): one dark pinned scene, 110 svh per project + 90.
// The track travels sideways by its own overflow (CSS, from --scene-progress, eased); each title runs ahead of its
// panel (later panels faster), each film drifts against its window, the outline word behind slides the other way, the
// rail fills and the count follows. Phones, short screens and reduced motion: the panels stack, nothing moves.
function Dolly({ projects, labels, backword, actions }: ProjectScenesProps) {
  const m = useMotion();
  const total = pad(projects.length);
  const root = useRef<HTMLDivElement>(null);
  // Keyboard focus, or the router returning to a project's link, may land on a panel that is off to the side: scroll
  // to where that panel is centred (the travel is eased with smoothstep, so invert it). Only while the track travels.
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const reveal = (event: Event) => {
      const panel = (event.target as HTMLElement).closest?.(".project-panel");
      const track = element.querySelector(".project-dolly-track");
      if (!panel || !track || getComputedStyle(track).position !== "absolute") return;
      const panels = [...element.querySelectorAll(".project-panel")];
      const target = panels.indexOf(panel) / Math.max(1, panels.length - 1);
      let low = 0;
      let high = 1;
      for (let step = 0; step < 30; step++) {
        const mid = (low + high) / 2;
        if (mid * mid * (3 - 2 * mid) < target) low = mid;
        else high = mid;
      }
      event.preventDefault();
      const aim = () => element.getBoundingClientRect().top + scrollY + (element.offsetHeight - innerHeight) * low;
      const go = () => scrollTo({ top: aim(), behavior: "instant" });
      go();
      // Returning from a closed project the page is still locked by the overlay (body overflow hidden ignores the
      // scroll) and may still be settling (views loading). Keep aiming each frame until it holds, for up to 3 s,
      // unless the visitor moves first.
      if (event.type === "reveal") {
        const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
        let stopped = false;
        const stop = () => { stopped = true; inputs.forEach((name) => removeEventListener(name, stop, true)); };
        inputs.forEach((name) => addEventListener(name, stop, { capture: true, passive: true }));
        const started = performance.now();
        const watch = () => {
          if (stopped) return;
          if (Math.abs(scrollY - aim()) > 2) go();
          if (performance.now() - started < 3000) requestAnimationFrame(watch);
          else stop();
        };
        requestAnimationFrame(watch);
      }
    };
    element.addEventListener("reveal", reveal);
    element.addEventListener("focusin", reveal);
    return () => {
      element.removeEventListener("reveal", reveal);
      element.removeEventListener("focusin", reveal);
    };
  }, []);
  return (
    <div ref={root} className="project-scenes project-dolly pinned-track" data-pin-phone="off" style={{ "--pin-length": `${110 * projects.length + 90}svh`, "--panels": projects.length } as CSSProperties} {...m.scene("pinned")}>
      <div className="project-dolly-stage pinned-stage">
        {backword && <p className="project-dolly-backword" aria-hidden="true">{backword} — {backword} —</p>}
        <div className="project-dolly-track">
          {projects.map((project, index) => {
            const { metadata } = project;
            const payload = { item: project, index };
            const href = actions.href("onItemOpen", payload);
            const open = (event: MouseEvent<HTMLAnchorElement>) => {
              if (plainClick(event)) rememberSharedTitle(event.currentTarget.closest(".project-scene")?.querySelector(".project-scene-title-text") ?? null);
              actions.link("onItemOpen", payload)(event);
            };
            const meta = [pad(index + 1), metadata.category, metadata.year].filter(Boolean).join(" · ");
            const code = [...(metadata.links ?? []).filter((link) => /^https:/.test(link.href))].sort((a, b) => Number(/github\.com/.test(b.href)) - Number(/github\.com/.test(a.href)))[0];
            return (
              <article key={metadata.slug} className="project-scene project-panel" style={{ "--i": index } as CSSProperties}>
                <div className="project-panel-copy">
                  <p className="project-scene-meta">{meta}</p>
                  <h3 className="project-scene-title project-panel-title"><a href={href} onClick={open} data-cursor={labels.projectCursor}><span className="project-scene-title-text">{metadata.title}</span></a></h3>
                  {metadata.outcome && <p className="project-panel-outcome">{metadata.outcome}</p>}
                  {metadata.result && <p className="project-panel-stat"><b><CountUp value={metadata.result.value} /></b><span>{metadata.result.label}</span></p>}
                  {metadata.stack && metadata.stack.length > 0 && <ul className="project-panel-tags">{metadata.stack.slice(0, 5).map((item) => <li key={item}>{item}</li>)}</ul>}
                  <div className="project-panel-actions">
                    <a className="project-scene-cta" href={href} onClick={open}>{labels.projectCta} <span aria-hidden="true">↗</span></a>
                    {code && <a className="project-scene-link" href={code.href} target="_blank" rel="noreferrer">{code.label} <span aria-hidden="true">↗</span></a>}
                  </div>
                </div>
                <div className="project-panel-window">
                  <Frame label={metadata.links?.find((link) => /^https?:/.test(link.href))?.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")}>
                    <span className="project-panel-film">{metadata.media ? <Media media={metadata.media} decorative className="project-scene-media" /> : <span className="project-scene-drawing"><TechnicalVisual visual={project.visual} large /></span>}</span>
                  </Frame>
                </div>
              </article>
            );
          })}
        </div>
        <div className="project-dolly-rail" aria-hidden="true"><i /></div>
        <p className="project-dolly-count" aria-hidden="true">{projects.map((project, index) => <span key={project.metadata.slug} style={{ "--i": index } as CSSProperties}>{pad(index + 1)} / {total}</span>)}</p>
      </div>
    </div>
  );
}

export default function ProjectScenes(props: ProjectScenesProps) {
  if (props.variant === "curve") return <ProjectCurve {...props} />;
  if (props.variant === "dolly") return <Dolly {...props} />;
  return <Scenes {...props} />;
}

function Scenes({ projects, labels, length, actions }: ProjectScenesProps) {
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
