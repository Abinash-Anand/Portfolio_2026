import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMotion } from "../engine/motion.ts";
import { Media } from "./Media.tsx";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import { engineeringMatrix, type EngineeringMatrixProps } from "./EngineeringMatrix.tsx";

// "How I engineer" (B07A, makeoverTaskList.md M2.6): pick a discipline on the left; the panel on the right shows its
// evidence, one card per project (poster, claim, evidence level, link to the case study). Projects only tagged with the
// discipline are listed as "evidence to come". Inside a 140 svh pin the selection also advances with scroll (equal
// step markers watched by an IntersectionObserver); a click or key press picks one directly. Phones: no pin, the
// disciplines as a row of chips. Evidence comes from the project data as before (engineeringMatrix).

export default function EngineeringMatrix({ disciplines, projects, labels, caption, taggedLabel, actions }: EngineeringMatrixProps) {
  const m = useMotion();
  const matrix = engineeringMatrix(disciplines, projects);
  const [selected, setSelected] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const total = disciplines.length;
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      // Scroll picks the discipline only while the stage is pinned (not on phones, short screens or reduced motion).
      (entries) => entries.forEach((entry) => {
        const stage = track.querySelector(".pinned-stage");
        if (entry.isIntersecting && stage && getComputedStyle(stage).position === "sticky") setSelected(Number((entry.target as HTMLElement).dataset.disciplineStep));
      }),
      { rootMargin: "-50% 0px -50%", threshold: 0 },
    );
    track.querySelectorAll("[data-discipline-step]").forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [total]);
  // Keep the picked chip in view in the phones' sideways row.
  useEffect(() => {
    const button = trackRef.current?.querySelectorAll<HTMLElement>(".engineering-discipline")[selected];
    const row = button?.parentElement;
    if (button && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: button.offsetLeft - row.offsetLeft - 8, behavior: "smooth" });
  }, [selected]);
  const discipline = disciplines[selected];
  if (!discipline) return null;
  const row = matrix[selected] ?? [];
  const evidence = projects.map((project, column) => ({ project, column, mark: row[column] })).filter((item) => item.mark?.level === "evidence");
  const tagged = projects.filter((_, column) => row[column]?.level === "tagged");
  const evidenceCount = (index: number) => (matrix[index] ?? []).filter((mark) => mark?.level === "evidence").length;
  return (
    <div className="engineering pinned-track" ref={trackRef} style={{ "--pin-length": "140svh" } as CSSProperties} data-pin-phone="off" {...m.scene("pinned")}>
      <div className="engineering-steps" aria-hidden="true">
        {disciplines.map((item, index) => <div key={item.id} data-discipline-step={index} style={{ height: `${100 / total}%` }} />)}
      </div>
      <div className="engineering-stage pinned-stage">
        <div className="engineering-disciplines" role="group" aria-label={caption}>
          {disciplines.map((item, index) => (
            <button key={item.id} type="button" className="engineering-discipline" aria-pressed={index === selected} onClick={() => setSelected(index)}>
              <span className="engineering-discipline-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="engineering-discipline-label">{item.label}</span>
              <span className="engineering-discipline-count" aria-hidden="true">{evidenceCount(index) || ""}</span>
            </button>
          ))}
        </div>
        <div className="engineering-panel" key={discipline.id} aria-live="polite">
          <div className="engineering-panel-head"><h3>{discipline.label}</h3></div>
          <p className="engineering-summary">{discipline.summary}</p>
          {evidence.map(({ project, column, mark }, order) => {
            const payload = { item: project, index: column };
            const level = mark?.evidence ? labels.evidence[mark.evidence] : undefined;
            return (
              <a key={project.metadata.slug} className="engineering-card" style={{ "--i": order } as CSSProperties} href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)}>
                <span className="engineering-card-poster" aria-hidden="true">{project.metadata.media ? <Media media={project.metadata.media} still decorative className="engineering-card-media" /> : <TechnicalVisual visual={project.visual} />}</span>
                <span className="engineering-card-copy">
                  <span className="engineering-card-project">{[project.metadata.title, project.metadata.year].filter(Boolean).join(" · ")}</span>
                  <span className="engineering-card-claim">{mark?.text}</span>
                  {level && <span className="evidence-label">{level}</span>}
                </span>
                <span className="engineering-card-arrow" aria-hidden="true">↗</span>
              </a>
            );
          })}
          {taggedLabel && tagged.length > 0 ? (
            <p className="engineering-tagged">
              <span className="engineering-tagged-label">{taggedLabel}</span>
              {tagged.map((project) => {
                const payload = { item: project, index: projects.indexOf(project) };
                return <a key={project.metadata.slug} href={actions.href("onItemOpen", payload)} onClick={actions.link("onItemOpen", payload)}>{project.metadata.title} <span aria-hidden="true">↗</span></a>;
              })}
            </p>
          ) : (tagged.length > 0 || evidence.length === 0) && (
            <p className="engineering-to-come">{tagged.length > 0 ? `${tagged.map((project) => project.metadata.title).join(", ")} · ${labels.legendTagged}` : labels.legendTagged}</p>
          )}
        </div>
      </div>
    </div>
  );
}
