import { Fragment, useEffect, useRef, useState } from "react";
import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { CaseStudy, CaseStudySection as CaseStudySectionData, CaseStudyVisual } from "../app/domain/caseStudy.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity } from "../registry/props.ts";
import { useMotion } from "../engine/motion.ts";
import { TechnicalVisual } from "./TechnicalVisual.tsx";

// A project's case study in four chapters (thesis, system, build, result) with a chapter rail that follows the
// overlay's own scroll.

type Project = PortfolioProjectView;

const props = z.object({
  project: entity<Project>(),
  detail: entity<Portfolio["projectDetail"]>(),
  labels: entity<Portfolio["labels"]>(),
});

function ArchitectureDiagram({ nodes, labels }: { nodes: readonly string[]; labels: Portfolio["projectDetail"]["architecture"] }) {
  const m = useMotion();
  const [active, setActive] = useState(nodes[0]);
  return (
    <div className="architecture">
      <div className="architecture-flow">
        {nodes.map((node, index) => (
          <div className="architecture-step scroll-layer" {...m.layer({ y: `${18 + index * 5},0,${-12 - index * 4}`, opacity: `${0.32 + index * 0.08},1,${0.6 - index * 0.05}`, phase: `${index * -0.02}` })} key={node}>
            <button className={active === node ? "active" : ""} onMouseEnter={() => setActive(node)} onFocus={() => setActive(node)} onClick={() => setActive(node)}>
              <small>0{index + 1}</small>{node}
            </button>
            {index < nodes.length - 1 && <span aria-hidden="true">→</span>}
          </div>
        ))}
      </div>
      <p><span>{labels.activeLabel}</span>{active}{labels.descriptionSuffix}</p>
    </div>
  );
}

type GraphVisual = Extract<CaseStudyVisual, { kind: "architecture-diagram" | "request-flow" | "data-flow" | "component-map" | "deployment-topology" }>;

function CaseStudyDiagram({ visual, labels }: { visual: GraphVisual; labels: Portfolio["projectDetail"]["architecture"] }) {
  const [active, setActive] = useState<string | null>(null);
  const activeNode = visual.nodes.find((node) => node.id === active);
  const related = new Set(visual.connections.filter((connection) => connection.from === active || connection.to === active).flatMap((connection) => [connection.from, connection.to]));
  return (
    <div className="cs-diagram">
      <p className="cs-visual-caption">{visual.description}</p>
      <div className="cs-diagram-flow">
        {visual.nodes.map((node, index) => (
          <Fragment key={node.id}>
            <button
              className={`cs-diagram-node${active === node.id ? " active" : ""}${active && active !== node.id && !related.has(node.id) ? " muted" : ""}`}
              onMouseEnter={() => setActive(node.id)} onFocus={() => setActive(node.id)} onClick={() => setActive(node.id)}
            ><small>0{index + 1}</small>{node.label}</button>
            {index < visual.nodes.length - 1 && <span aria-hidden="true">→</span>}
          </Fragment>
        ))}
      </div>
      {visual.connections.length > 0 && (
        <ul className="cs-connections">
          {visual.connections.map((connection, index) => {
            const dimmed = active !== null && connection.from !== active && connection.to !== active;
            return (
              <li key={index} className={dimmed ? "muted" : active ? "lit" : ""}>
                <span>{visual.nodes.find((node) => node.id === connection.from)?.label ?? connection.from}</span>
                <b aria-hidden="true">→</b>
                <span>{visual.nodes.find((node) => node.id === connection.to)?.label ?? connection.to}</span>
                {connection.label && <small>{connection.label}</small>}
              </li>
            );
          })}
        </ul>
      )}
      {activeNode?.responsibility && <p className="cs-diagram-description"><span>{labels.activeLabel}</span>{activeNode.responsibility}</p>}
    </div>
  );
}

type CaseStudyLabels = NonNullable<Portfolio["projectDetail"]["caseStudyLabels"]>;
type CaseStudyDecisionData = NonNullable<CaseStudy["technicalDecisions"]>[number];

function CaseStudyParagraphs({ section }: { section: CaseStudySectionData }) {
  return <>{section.title && <h4>{section.title}</h4>}{section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</>;
}

function CaseStudyField({ eyebrow, section }: { eyebrow: string; section: CaseStudySectionData }) {
  return <div className="cs-block"><p className="cs-eyebrow">{eyebrow}</p><CaseStudyParagraphs section={section} /></div>;
}

function CaseStudyDecision({ decision, index, labels }: { decision: CaseStudyDecisionData; index: number; labels: CaseStudyLabels }) {
  return (
    <div className="cs-decision">
      <span className="cs-decision-number">0{index + 1}</span>
      <div className="cs-decision-body">
        <h4>{decision.title}</h4>
        <div className="cs-block"><p className="cs-eyebrow">{labels.chosen}</p><CaseStudyParagraphs section={decision.decision} /></div>
        {decision.rationale && <CaseStudyField eyebrow={labels.rationale} section={decision.rationale} />}
        {decision.alternatives && decision.alternatives.length > 0 && (
          <div className="cs-block"><p className="cs-eyebrow">{labels.alternatives}</p>
            <ul className="cs-alternatives">{decision.alternatives.map((alternative, altIndex) => <li key={altIndex}><strong>{alternative.approach}</strong><span>{alternative.tradeOff}</span></li>)}</ul>
          </div>
        )}
        {decision.implementation && <CaseStudyParagraphs section={decision.implementation} />}
        {decision.learning && <CaseStudyParagraphs section={decision.learning} />}
      </div>
    </div>
  );
}

function CaseStudyLinks({ links, eyebrow }: { links: NonNullable<CaseStudy["links"]>; eyebrow: string }) {
  return (
    <div className="cs-block cs-links">
      <p className="cs-eyebrow">{eyebrow}</p>
      <ul>{links.map((link, index) => <li key={index}><a href={link.href} target={link.href.startsWith("http") ? "_blank" : undefined} rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}>{`${link.label} ↗`}</a></li>)}</ul>
    </div>
  );
}

function CaseStudyResults({ results, labels }: { results: NonNullable<CaseStudy["results"]>; labels: CaseStudyLabels }) {
  if (results.status === "not-documented") return <div className="cs-results"><p className="cs-note">{results.note ?? labels.undocumentedResult}</p></div>;
  return (
    <div className="cs-results">
      <CaseStudyParagraphs section={results.summary} />
      {results.metrics && results.metrics.length > 0 && (
        <div className="cs-block"><p className="cs-eyebrow">{labels.metrics}</p>
          <ul className="cs-metrics">{results.metrics.map((metric, index) => <li key={index}><b>{metric.value}</b><span>{metric.unit}</span><small>{metric.label}</small></li>)}</ul>
        </div>
      )}
      {results.links && results.links.length > 0 && <CaseStudyLinks links={results.links} eyebrow={labels.links} />}
    </div>
  );
}

function CaseStudyVisualBlock({ visual, architectureLabels }: { visual: CaseStudyVisual; architectureLabels: Portfolio["projectDetail"]["architecture"] }) {
  if (visual.kind === "code-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code"><code>{visual.code}</code></pre></div>;
  if (visual.kind === "terminal-excerpt") return <div className="cs-visual"><p className="cs-visual-caption">{visual.description}</p><pre className="cs-code">{visual.commands.map((command, index) => <Fragment key={index}>{`$ ${command}`}{"\n"}</Fragment>)}{visual.output}</pre></div>;
  if (visual.kind === "ui-evidence") return <div className="cs-visual"><img className="cs-visual-image" src={visual.assetPath} alt={visual.alt} />{visual.caption && <p className="cs-visual-caption">{visual.caption}</p>}</div>;
  if (visual.kind === "sequence-flow") return (
    <div className="cs-visual">
      <p className="cs-visual-caption">{visual.description}</p>
      <ul className="cs-connections">{visual.steps.map((step, index) => <li key={index}><span>{visual.participants.find((participant) => participant.id === step.from)?.label ?? step.from}</span><b aria-hidden="true">→</b><span>{visual.participants.find((participant) => participant.id === step.to)?.label ?? step.to}</span>{step.message}</li>)}</ul>
    </div>
  );
  return <CaseStudyDiagram visual={visual} labels={architectureLabels} />;
}

function TechnicalSurface({ stack, label }: { stack: readonly string[]; label: string }) {
  return (
    <div className="cs-surface">
      <p className="cs-eyebrow">{label}</p>
      <ul>{stack.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}

function evidenceSplit(text: string): { lead: string; rest: string } | null {
  const match = /^(\S+)\s+(.+)$/.exec(text);
  return match && /^[\d+]/.test(match[1]) ? { lead: match[1], rest: match[2] } : null;
}

function EvidenceGrid({ items }: { items: readonly string[] }) {
  return (
    <ul className="cs-evidence-grid">
      {items.map((item, index) => {
        const split = evidenceSplit(item);
        return <li key={index}>{split ? <><b>{split.lead}</b><span className="cs-evidence-caption">{split.rest}</span></> : <span className="cs-evidence-plain">{item}</span>}</li>;
      })}
    </ul>
  );
}

function CaseStudyView({ project, detail, labels }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const caseStudy = project.caseStudy;
  const cs = detail.caseStudyLabels;
  const detailRef = useRef<HTMLElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const storySteps = detail.storySteps;
  useEffect(() => {
    const detail = detailRef.current;
    const root = detail?.closest(".overlay-scroll");
    if (!detail || !root) return;
    const sections = [...detail.querySelectorAll<HTMLElement>("[data-story-step]")];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveStep(Number((entry.target as HTMLElement).dataset.storyStep));
      }),
      { root, rootMargin: "-32% 0px -54%", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [project]);
  const overviewParagraphs = caseStudy?.overview?.paragraphs;
  const overviewLede = overviewParagraphs?.[0] ?? project.metadata.description;
  const overviewRest = overviewParagraphs?.slice(1) ?? [];
  const constraintItems = caseStudy?.constraints && caseStudy.constraints.length > 0 ? caseStudy.constraints : null;
  const graphVisuals = caseStudy?.visuals?.filter((visual): visual is GraphVisual => ["architecture-diagram", "request-flow", "data-flow", "component-map", "deployment-topology"].includes(visual.kind)) ?? [];
  const otherVisuals = caseStudy?.visuals?.filter((visual) => !graphVisuals.includes(visual as GraphVisual)) ?? [];
  const kicker = project.metadata.kicker ?? project.metadata.category;
  const constraintsCopy = constraintItems ? constraintItems.map((constraint, index) => <CaseStudyParagraphs key={index} section={constraint} />) : project.narrative.constraints && <p>{project.narrative.constraints}</p>;
  return (
    <article className="project-detail" ref={detailRef} data-active-step={activeStep}>
      <header className="detail-intro" {...m.scene()}>
        {kicker && <p className="detail-kicker scroll-layer" {...m.layer({ y: "16,0,-12", opacity: "0.35,1,0.45" })}>{kicker}</p>}
        <h2 className="detail-title scroll-layer type-parallax" {...m.layer({ y: "60,0,-70", scale: "0.97,1,0.95", opacity: "0.18,1,0.28", phase: "-0.01" })}>{project.metadata.title}</h2>
        {project.metadata.description && <p className="detail-summary scroll-layer" {...m.layer({ y: "40,0,-55", opacity: "0.12,1,0.22", phase: "-0.02" })}>{project.metadata.description}</p>}
        {(project.metadata.year || project.metadata.role) && <div className="detail-meta-row scroll-layer" {...m.layer({ y: "20,0,-30", opacity: "0.2,1,0.3", phase: "-0.03" })}>{project.metadata.year && <span>{project.metadata.year}</span>}{project.metadata.role && <span>{project.metadata.role}</span>}</div>}
      </header>
      <div className="detail-art" {...m.scene()}><div className="detail-art-layer scroll-layer" {...m.layer({ y: "90,0,-90", scale: "1.08,1,1.06", opacity: "0.25,1,0.35" })}><TechnicalVisual visual={project.visual} large /></div></div>
      <div className="detail-body">
        <nav className="case-progress" aria-label={labels.caseProgressAria} tabIndex={0}>
          {storySteps.map((step, index) => <span className={activeStep === index ? "active" : ""} key={step}><b>0{index + 1}</b>{step}</span>)}
        </nav>
        <div className="detail-chapters">

          <section data-story-step="0" {...m.scene()}>
            <p className="chapter-label scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "0.3,1,0.4" })}>{detail.sectionLabels[0]}</p>
            {cs && <p className="chapter-question scroll-layer" {...m.layer({ y: "16,0,-13", opacity: "0.3,1,0.4", phase: "-0.01" })}>{cs.questions[0]}</p>}
            {overviewLede && <h3 className="chapter-statement scroll-layer type-parallax" {...m.layer({ y: "38,0,-30", opacity: "0.15,1,0.3", phase: "-0.02" })}>{overviewLede}</h3>}
            {overviewRest.length > 0 && <div className="chapter-explanation scroll-layer" {...m.layer({ y: "32,0,-25", opacity: "0.18,1,0.3", phase: "-0.03" })}>{overviewRest.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
            {cs && (project.metadata.category || project.metadata.role) && (
              <div className="cs-evidence-row scroll-layer" {...m.layer({ y: "36,0,-28", opacity: "0.2,1,0.3", phase: "-0.04" })}>
                {project.metadata.category && <div><p className="cs-evidence-value">{project.metadata.category}</p><p className="cs-evidence-label">{cs.category}</p></div>}
                {project.metadata.role && <div><p className="cs-evidence-value">{project.metadata.role}</p><p className="cs-evidence-label">{cs.role}</p></div>}
              </div>
            )}
            {caseStudy?.role && cs && <div className="scroll-layer" {...m.layer({ y: "30,0,-24", opacity: "0.2,1,0.3", phase: "-0.05" })}><CaseStudyField eyebrow={cs.role} section={caseStudy.role} /></div>}
            {(project.narrative.problem || caseStudy?.problem) && (
              <div className="cs-block chapter-thesis-problem scroll-layer" {...m.layer({ y: "32,0,-25", opacity: "0.18,1,0.3", phase: "-0.03" })}>
                <p className="cs-eyebrow">{detail.decisionLabels[0]}</p>
                {project.narrative.problem && <p className="chapter-explanation-inline">{project.narrative.problem}</p>}
                {caseStudy?.problem && <div className="chapter-explanation"><CaseStudyParagraphs section={caseStudy.problem} /></div>}
              </div>
            )}
            {((caseStudy?.context && cs) || constraintsCopy) && (
              <div className="cs-split-row scroll-layer" {...m.layer({ y: "36,0,-28", opacity: "0.2,1,0.3", phase: "-0.04" })}>
                {caseStudy?.context && cs && <div className="cs-split-col"><p className="cs-eyebrow">{cs.context}</p><CaseStudyParagraphs section={caseStudy.context} /></div>}
                {constraintsCopy && (
                  <div className="cs-split-col">
                    <p className="cs-eyebrow">{detail.decisionLabels[1]}</p>
                    {constraintsCopy}
                  </div>
                )}
              </div>
            )}
          </section>

          <section data-story-step="1" {...m.scene()}>
            <p className="chapter-label scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "0.3,1,0.4" })}>{detail.sectionLabels[1]}</p>
            {cs && <p className="chapter-question scroll-layer" {...m.layer({ y: "16,0,-13", opacity: "0.3,1,0.4", phase: "-0.01" })}>{cs.questions[1]}</p>}
            {graphVisuals.length === 0 && project.narrative.architecture.length > 0 && <ArchitectureDiagram nodes={project.narrative.architecture} labels={detail.architecture} />}
            {graphVisuals.map((visual) => <div className="scroll-layer" {...m.layer({ y: "40,0,-30", opacity: "0.18,1,0.3" })} key={visual.id}><CaseStudyDiagram visual={visual} labels={detail.architecture} /></div>)}
            {otherVisuals.map((visual) => <div className="scroll-layer" {...m.layer({ y: "40,0,-30", opacity: "0.18,1,0.3" })} key={visual.id}><CaseStudyVisualBlock visual={visual} architectureLabels={detail.architecture} /></div>)}
            {caseStudy?.architecture && <div className="cs-architecture-detail scroll-layer" {...m.layer({ y: "34,0,-27", opacity: "0.2,1,0.3", phase: "-0.03" })}><CaseStudyParagraphs section={caseStudy.architecture} /></div>}
          </section>

          <section className="implementation" data-story-step="2" {...m.scene()}>
            <p className="chapter-label scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "0.3,1,0.4" })}>{detail.sectionLabels[2]}</p>
            {cs && <p className="chapter-question scroll-layer" {...m.layer({ y: "16,0,-13", opacity: "0.3,1,0.4", phase: "-0.01" })}>{cs.questions[2]}</p>}
            {project.narrative.decision && <h3 className="chapter-statement scroll-layer type-parallax" {...m.layer({ y: "38,0,-30", opacity: "0.15,1,0.3", phase: "-0.02" })}>{project.narrative.decision}</h3>}
            {caseStudy?.technicalDecisions && caseStudy.technicalDecisions.length > 0 && cs && (
              <div className="cs-decisions scroll-layer" {...m.layer({ y: "34,0,-27", opacity: "0.15,1,0.3", phase: "-0.03" })}>
                <p className="cs-eyebrow">{cs.decisions}</p>
                {caseStudy.technicalDecisions.map((decision, index) => <CaseStudyDecision key={decision.id} decision={decision} index={index} labels={cs} />)}
              </div>
            )}
            {caseStudy?.implementation && <div className="chapter-explanation scroll-layer" {...m.layer({ y: "32,0,-25", opacity: "0.18,1,0.3", phase: "-0.04" })}><CaseStudyParagraphs section={caseStudy.implementation} /></div>}
            <div className="cs-code-block scroll-layer" {...m.layer({ y: "30,0,-24", opacity: "0.2,1,0.3", phase: "-0.05" })}><code>{project.implementation.lines.map((line, index) => <Fragment key={index}>{line}{index < project.implementation.lines.length - 1 && <br />}</Fragment>)}</code><p>{project.implementation.summary}</p></div>
            {project.metadata.stack.length > 0 && cs && <div className="scroll-layer" {...m.layer({ y: "28,0,-22", opacity: "0.2,1,0.3", phase: "-0.06" })}><TechnicalSurface stack={project.metadata.stack} label={cs.technicalSurface} /></div>}
          </section>

          <section className="result-chapter" data-story-step="3" {...m.scene()}>
            <p className="chapter-label scroll-layer" {...m.layer({ y: "18,0,-14", opacity: "0.3,1,0.4" })}>{detail.sectionLabels[3]}</p>
            {cs && <p className="chapter-question scroll-layer" {...m.layer({ y: "16,0,-13", opacity: "0.3,1,0.4", phase: "-0.01" })}>{cs.questions[3]}</p>}
            {project.narrative.result && <p className="result-statement scroll-layer" {...m.layer({ y: "90,0,-45", scale: "0.97,1,0.98", opacity: "0.08,1,0.35", phase: "-0.02" })}>{project.narrative.result}</p>}
            {project.metadata.highlights && project.metadata.highlights.length > 0 && <div className="scroll-layer" {...m.layer({ y: "34,0,-27", opacity: "0.2,1,0.3", phase: "-0.03" })}><EvidenceGrid items={project.metadata.highlights} /></div>}
            {caseStudy?.results && cs && <div className="scroll-layer" {...m.layer({ y: "30,0,-24", opacity: "0.2,1,0.3", phase: "-0.04" })}><CaseStudyResults results={caseStudy.results} labels={cs} /></div>}
            {caseStudy?.learnings && caseStudy.learnings.length > 0 && cs && (
              <div className="cs-block cs-learnings scroll-layer" {...m.layer({ y: "30,0,-24", opacity: "0.18,1,0.3", phase: "-0.05" })}><p className="cs-eyebrow">{cs.learnings}</p>
                {caseStudy.learnings.map((learning, index) => <CaseStudyParagraphs key={index} section={learning} />)}
              </div>
            )}
            {caseStudy?.links && caseStudy.links.length > 0 && cs && <div className="scroll-layer" {...m.layer({ y: "28,0,-22", opacity: "0.18,1,0.3", phase: "-0.06" })}><CaseStudyLinks links={caseStudy.links} eyebrow={cs.links} /></div>}
          </section>

        </div>
      </div>
    </article>
  );
}

export const caseStudy = defineComponent({ props, component: CaseStudyView });
