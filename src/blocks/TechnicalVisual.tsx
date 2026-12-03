import type { TechnicalVisualData } from "../app/domain/portfolioData.ts";

/** The small monochrome technical illustration of a project (rows and case-study header). */
export function TechnicalVisual({ visual, large = false }: { visual: TechnicalVisualData; large?: boolean }) {
  if (visual.kind === "pipeline") {
    return <div className={`tech-visual pipeline ${large ? "large" : ""}`}><i /><i /><i /><i /><span>{visual.labels[0]}</span><span>{visual.labels[1]}</span><span>{visual.labels[2]}</span></div>;
  }
  if (visual.kind === "radar") {
    return <div className={`tech-visual radar ${large ? "large" : ""}`}><i /><i /><i /><span className="radar-line" /><b>{visual.label}</b></div>;
  }
  if (visual.kind === "retrieval") {
    return <div className={`tech-visual retrieval ${large ? "large" : ""}`}><span>{visual.labels[0]}</span><i /><span>{visual.labels[1]}</span><i /><span>{visual.labels[2]}</span><i /><span>{visual.labels[3]}</span></div>;
  }
  return <div className={`tech-visual nodes ${large ? "large" : ""}`}><i /><i /><i /><i /><i /><span>{visual.label}</span></div>;
}
