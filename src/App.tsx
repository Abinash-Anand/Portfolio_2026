import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useScrollSceneEngine } from "./useParallaxEngine";
import { layoutStackTiles, stackTileMotion } from "./stackLayout";
import { educationChapterMotion, educationIndicatorHeight, educationMarkerTravel } from "./educationMotion";
import { portfolioStore, type PortfolioProjectView } from "./app/application/portfolioProjects";
import type { Portfolio, TechnicalVisualData, Capability, Experience as ExperienceEntry, EngineeringPrinciple, EducationChapter } from "./app/domain/portfolioData";
import type { CaseStudy, CaseStudySection as CaseStudySectionData, CaseStudyVisual } from "./app/domain/caseStudy";
import type { PortfolioStore } from "./app/application/PortfolioStore";
import { noAnalytics, type AnalyticsPort } from "./app/application/AnalyticsPort";
import { isProjectSpace, projectPath, slugFromPath } from "./projectRoute";

type Project = PortfolioProjectView;
type PortfolioProps = { portfolio: Portfolio; analytics?: AnalyticsPort };

const motion = { fast: 200, normal: 350, medium: 500, slow: 800, cinematic: 1000 };
const useMotionSystem = useScrollSceneEngine;

function ScrollProgress() {
  return <div className="scroll-progress" aria-hidden="true" />;
}

function Cursor() {
  const cursor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = cursor.current;
    if (!node || !matchMedia("(pointer: fine)").matches) return;
    const over = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      const label = target?.dataset.cursor || "";
      if (node.textContent !== label) {
        node.dataset.state = target ? "active" : "";
        node.textContent = label;
      }
    };
    document.addEventListener("mouseover", over);
    return () => {
      document.removeEventListener("mouseover", over);
    };
  }, []);
  return <div ref={cursor} className="cursor" aria-hidden="true" />;
}

function Navigation({ portfolio, analytics = noAnalytics }: PortfolioProps) {
  const [active, setActive] = useState<string>(portfolio.navigation.initialSection);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("main section[id]")];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-35% 0px -55%" },
    );
    sections.forEach((section) => observer.observe(section));
    let pageRange = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    let lastDepth = 0;
    const onResize = () => { pageRange = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const onScroll = () => {
      setScrolled(scrollY > 24);
      const percent = Math.min(100, Math.floor(scrollY / pageRange * 100));
      for (const depth of [25, 50, 75, 100] as const) {
        if (percent >= depth && lastDepth < depth) { lastDepth = depth; analytics.track({name: "scroll_depth", percent: depth}); }
      }
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
    };
  }, [analytics]);
  const links = portfolio.navigation.links;
  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <a className="wordmark" href="#top">{portfolio.person.name}</a>
      <nav aria-label={portfolio.navigation.label}>
        {links.map(({section: href, label}) => (
          <a key={href} className={active === href ? "active" : ""} href={`#${href}`}>{label}</a>
        ))}
      </nav>
      <a className="nav-contact" href={`#${portfolio.navigation.contact.section}`} onClick={() => analytics.track({name: "contact_click", kind: "navigation"})} data-cursor={portfolio.navigation.contact.cursor}>{`${portfolio.navigation.contact.label} `}<span>↘</span></a>
    </header>
  );
}

function SectionHeader({ index, eyebrow, title, note }: { index: string; eyebrow: string; title: string; note?: string }) {
  return (
    <header className="section-header reveal" data-scroll-scene>
      <div className="section-kicker reveal-label scroll-layer" data-scroll-layer data-y="10,0,-8" data-opacity="0.4,1,0.45" data-damping="0.14" data-phase="-0.005"><span>{index}</span><span>{eyebrow}</span></div>
      <h2 className="reveal-heading scroll-layer type-parallax" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4" data-damping="0.16" data-phase="-0.015">{title}</h2>
      {note && <p className="section-note reveal-meta scroll-layer" data-scroll-layer data-y="12,0,-16" data-opacity="0.35,1,0.4" data-damping="0.2" data-phase="-0.025">{note}</p>}
    </header>
  );
}

function TechnicalVisual({ visual, large = false }: { visual: TechnicalVisualData; large?: boolean }) {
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

function Hero({ portfolio }: PortfolioProps) {
  return (
    <section className="hero" id="top" data-scroll-scene data-scene-origin="visible">
      <div className="hero-sticky">
        <div className="hero-grid scroll-layer" data-scroll-layer data-y="-45,0,85" data-scale="1.025,1,0.99" data-opacity="0.85,1,0.78" data-damping="0.13" aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-eyebrow scroll-layer" data-scroll-layer data-y="0,0,-18" data-opacity="1,1,0.4" data-damping="0.14" data-phase="-0.005">{portfolio.person.role}</p>
          <h1 className="hero-title scroll-layer type-parallax" data-scroll-layer data-y="0,0,-48" data-opacity="1,1,0.3" data-damping="0.15" data-phase="-0.015">
            {portfolio.person.statement.split("\n").map((line) => <span key={line}>{line}</span>)}
          </h1>
          <p className="hero-summary scroll-layer" data-scroll-layer data-y="0,0,-60" data-opacity="1,1,0.25" data-damping="0.2" data-phase="-0.03">{portfolio.person.summary}</p>
        </div>
        <div className="hero-portrait-zone">
          <div className="hero-portrait">
            <span className="hero-portrait-plate hero-portrait-plate-top scroll-layer" data-scroll-layer data-y="-16,0,22" data-opacity="1,1,0.55" data-damping="0.14" aria-hidden="true" />
            <span className="hero-portrait-plate hero-portrait-plate-bottom scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="1,1,0.55" data-damping="0.145" data-phase="0.02" aria-hidden="true" />
            <img className="hero-portrait-image scroll-layer" data-scroll-layer data-y="-30,0,38" data-opacity="1,1,0.5" data-pointer="8" data-damping="0.16" src={portfolio.person.portrait} alt={portfolio.person.name} />
          </div>
          <div className="hero-meta scroll-layer" data-scroll-layer data-y="0,0,-24" data-opacity="1,1,0.4" data-damping="0.18" data-phase="0.015">
            <span className="hero-meta-location">{portfolio.person.location}</span>
            <span className="hero-meta-connector" aria-hidden="true" />
            <span className="hero-meta-name">{portfolio.person.name}</span>
            <span className="hero-meta-rule" aria-hidden="true" />
            <span className="hero-meta-role">{portfolio.person.role}</span>
          </div>
        </div>
        <a className="scroll-cue scroll-layer" data-scroll-layer data-y="-10,0,-110" data-opacity="1,1,0" data-damping="0.14" data-phase="0.03" href={`#${portfolio.hero.scrollCue.section}`}><span>{portfolio.hero.scrollCue.label}</span><span>↓</span></a>
      </div>
    </section>
  );
}

function MagneticButton({ children, className = "", ...props }: React.ComponentProps<"button">) {
  return <span className="magnetic-anchor"><button className={`magnetic ${className}`} {...props}>{children}</button></span>;
}

function DetailOverlay({ open, onClose, label, labels, children }: { open: boolean; onClose: () => void; label: string; labels: Portfolio["labels"]["overlay"]; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement;
    document.body.classList.add("overlay-open");
    const focusTimer = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), motion.normal);
    const key = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => {
      document.body.classList.remove("overlay-open");
      clearTimeout(focusTimer);
      removeEventListener("keydown", key);
      previous?.focus({ preventScroll: true });
    };
  }, [open, onClose]);
  return createPortal(
    <div className={`overlay ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={label} aria-hidden={!open}>
      <div className="overlay-bar"><span>{label}</span><MagneticButton ref={closeRef} className="close" onClick={onClose} aria-label={labels.closeAria}>{`${labels.close} `}<span>×</span></MagneticButton></div>
      <div className="overlay-scroll">{children}</div>
    </div>,
    document.body,
  );
}

function ArchitectureDiagram({ nodes, labels }: { nodes: readonly string[]; labels: Portfolio["projectDetail"]["architecture"] }) {
  const [active, setActive] = useState(nodes[0]);
  return (
    <div className="architecture">
      <div className="architecture-flow">
        {nodes.map((node, index) => (
          <div className="architecture-step scroll-layer" data-scroll-layer data-y={`${18 + index * 5},0,${-12 - index * 4}`} data-opacity={`${0.32 + index * 0.08},1,${0.6 - index * 0.05}`} data-phase={`${index * -0.02}`} key={node}>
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

function ProjectDetail({ project, detail, labels }: { project: Project; detail: Portfolio["projectDetail"]; labels: Portfolio["labels"] }) {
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
      <header className="detail-intro" data-scroll-scene>
        {kicker && <p className="detail-kicker scroll-layer" data-scroll-layer data-y="16,0,-12" data-opacity="0.35,1,0.45">{kicker}</p>}
        <h2 className="detail-title scroll-layer type-parallax" data-scroll-layer data-y="60,0,-70" data-scale="0.97,1,0.95" data-opacity="0.18,1,0.28" data-phase="-0.01">{project.metadata.title}</h2>
        {project.metadata.description && <p className="detail-summary scroll-layer" data-scroll-layer data-y="40,0,-55" data-opacity="0.12,1,0.22" data-phase="-0.02">{project.metadata.description}</p>}
        {(project.metadata.year || project.metadata.role) && <div className="detail-meta-row scroll-layer" data-scroll-layer data-y="20,0,-30" data-opacity="0.2,1,0.3" data-phase="-0.03">{project.metadata.year && <span>{project.metadata.year}</span>}{project.metadata.role && <span>{project.metadata.role}</span>}</div>}
      </header>
      <div className="detail-art" data-scroll-scene><div className="detail-art-layer scroll-layer" data-scroll-layer data-y="90,0,-90" data-scale="1.08,1,1.06" data-opacity="0.25,1,0.35"><TechnicalVisual visual={project.visual} large /></div></div>
      <div className="detail-body">
        <nav className="case-progress" aria-label={labels.caseProgressAria}>
          {storySteps.map((step, index) => <span className={activeStep === index ? "active" : ""} key={step}><b>0{index + 1}</b>{step}</span>)}
        </nav>
        <div className="detail-chapters">

          <section data-story-step="0" data-scroll-scene>
            <p className="chapter-label scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4">{detail.sectionLabels[0]}</p>
            {cs && <p className="chapter-question scroll-layer" data-scroll-layer data-y="16,0,-13" data-opacity="0.3,1,0.4" data-phase="-0.01">{cs.questions[0]}</p>}
            {overviewLede && <h3 className="chapter-statement scroll-layer type-parallax" data-scroll-layer data-y="38,0,-30" data-opacity="0.15,1,0.3" data-phase="-0.02">{overviewLede}</h3>}
            {overviewRest.length > 0 && <div className="chapter-explanation scroll-layer" data-scroll-layer data-y="32,0,-25" data-opacity="0.18,1,0.3" data-phase="-0.03">{overviewRest.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
            {cs && (project.metadata.category || project.metadata.role) && (
              <div className="cs-evidence-row scroll-layer" data-scroll-layer data-y="36,0,-28" data-opacity="0.2,1,0.3" data-phase="-0.04">
                {project.metadata.category && <div><p className="cs-evidence-value">{project.metadata.category}</p><p className="cs-evidence-label">{cs.category}</p></div>}
                {project.metadata.role && <div><p className="cs-evidence-value">{project.metadata.role}</p><p className="cs-evidence-label">{cs.role}</p></div>}
              </div>
            )}
            {caseStudy?.role && cs && <div className="scroll-layer" data-scroll-layer data-y="30,0,-24" data-opacity="0.2,1,0.3" data-phase="-0.05"><CaseStudyField eyebrow={cs.role} section={caseStudy.role} /></div>}
          </section>

          <section data-story-step="1" data-scroll-scene>
            <p className="chapter-label scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4">{detail.sectionLabels[1]}</p>
            {cs && <p className="chapter-question scroll-layer" data-scroll-layer data-y="16,0,-13" data-opacity="0.3,1,0.4" data-phase="-0.01">{cs.questions[1]}</p>}
            {project.narrative.problem && <h3 className="chapter-statement scroll-layer type-parallax" data-scroll-layer data-y="38,0,-30" data-opacity="0.15,1,0.3" data-phase="-0.02">{project.narrative.problem}</h3>}
            {caseStudy?.problem && <div className="chapter-explanation scroll-layer" data-scroll-layer data-y="32,0,-25" data-opacity="0.18,1,0.3" data-phase="-0.03"><CaseStudyParagraphs section={caseStudy.problem} /></div>}
            {((caseStudy?.context && cs) || constraintsCopy) && (
              <div className="cs-split-row scroll-layer" data-scroll-layer data-y="36,0,-28" data-opacity="0.2,1,0.3" data-phase="-0.04">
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

          <section data-story-step="2" data-scroll-scene>
            <p className="chapter-label scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4">{detail.sectionLabels[1]}</p>
            {cs && <p className="chapter-question scroll-layer" data-scroll-layer data-y="16,0,-13" data-opacity="0.3,1,0.4" data-phase="-0.01">{cs.questions[2]}</p>}
            {project.narrative.decision && <p className="chapter-explanation-inline scroll-layer" data-scroll-layer data-y="30,0,-24" data-opacity="0.18,1,0.3" data-phase="-0.02">{project.narrative.decision}</p>}
            {graphVisuals.length === 0 && project.narrative.architecture.length > 0 && <ArchitectureDiagram nodes={project.narrative.architecture} labels={detail.architecture} />}
            {graphVisuals.map((visual) => <div className="scroll-layer" data-scroll-layer data-y="40,0,-30" data-opacity="0.18,1,0.3" key={visual.id}><CaseStudyDiagram visual={visual} labels={detail.architecture} /></div>)}
            {otherVisuals.map((visual) => <div className="scroll-layer" data-scroll-layer data-y="40,0,-30" data-opacity="0.18,1,0.3" key={visual.id}><CaseStudyVisualBlock visual={visual} architectureLabels={detail.architecture} /></div>)}
            {caseStudy?.architecture && <div className="cs-architecture-detail scroll-layer" data-scroll-layer data-y="34,0,-27" data-opacity="0.2,1,0.3" data-phase="-0.03"><CaseStudyParagraphs section={caseStudy.architecture} /></div>}
          </section>

          <section className="implementation" data-story-step="3" data-scroll-scene>
            <p className="chapter-label scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4">{detail.sectionLabels[2]}</p>
            {cs && <p className="chapter-question scroll-layer" data-scroll-layer data-y="16,0,-13" data-opacity="0.3,1,0.4" data-phase="-0.01">{cs.questions[3]}</p>}
            {caseStudy?.implementation && <div className="chapter-explanation scroll-layer" data-scroll-layer data-y="32,0,-25" data-opacity="0.18,1,0.3" data-phase="-0.02"><CaseStudyParagraphs section={caseStudy.implementation} /></div>}
            <div className="cs-code-block scroll-layer" data-scroll-layer data-y="30,0,-24" data-opacity="0.2,1,0.3" data-phase="-0.03"><code>{project.implementation.lines.map((line, index) => <Fragment key={index}>{line}{index < project.implementation.lines.length - 1 && <br />}</Fragment>)}</code><p>{project.implementation.summary}</p></div>
            {project.metadata.stack.length > 0 && cs && <div className="scroll-layer" data-scroll-layer data-y="28,0,-22" data-opacity="0.2,1,0.3" data-phase="-0.04"><TechnicalSurface stack={project.metadata.stack} label={cs.technicalSurface} /></div>}
            {caseStudy?.technicalDecisions && caseStudy.technicalDecisions.length > 0 && cs && (
              <div className="cs-decisions scroll-layer" data-scroll-layer data-y="34,0,-27" data-opacity="0.15,1,0.3" data-phase="-0.05">
                <p className="cs-eyebrow">{cs.decisions}</p>
                {caseStudy.technicalDecisions.map((decision, index) => <CaseStudyDecision key={decision.id} decision={decision} index={index} labels={cs} />)}
              </div>
            )}
          </section>

          <section className="result-chapter" data-story-step="4" data-scroll-scene>
            <p className="chapter-label scroll-layer" data-scroll-layer data-y="18,0,-14" data-opacity="0.3,1,0.4">{detail.sectionLabels[3]}</p>
            {cs && <p className="chapter-question scroll-layer" data-scroll-layer data-y="16,0,-13" data-opacity="0.3,1,0.4" data-phase="-0.01">{cs.questions[4]}</p>}
            {project.narrative.result && <p className="result-statement scroll-layer" data-scroll-layer data-y="90,0,-45" data-scale="0.97,1,0.98" data-opacity="0.08,1,0.35" data-phase="-0.02">{project.narrative.result}</p>}
            {project.metadata.highlights && project.metadata.highlights.length > 0 && <div className="scroll-layer" data-scroll-layer data-y="34,0,-27" data-opacity="0.2,1,0.3" data-phase="-0.03"><EvidenceGrid items={project.metadata.highlights} /></div>}
            {caseStudy?.results && cs && <div className="scroll-layer" data-scroll-layer data-y="30,0,-24" data-opacity="0.2,1,0.3" data-phase="-0.04"><CaseStudyResults results={caseStudy.results} labels={cs} /></div>}
            {caseStudy?.learnings && caseStudy.learnings.length > 0 && cs && (
              <div className="cs-block cs-learnings scroll-layer" data-scroll-layer data-y="30,0,-24" data-opacity="0.18,1,0.3" data-phase="-0.05"><p className="cs-eyebrow">{cs.learnings}</p>
                {caseStudy.learnings.map((learning, index) => <CaseStudyParagraphs key={index} section={learning} />)}
              </div>
            )}
            {caseStudy?.links && caseStudy.links.length > 0 && cs && <div className="scroll-layer" data-scroll-layer data-y="28,0,-22" data-opacity="0.18,1,0.3" data-phase="-0.06"><CaseStudyLinks links={caseStudy.links} eyebrow={cs.links} /></div>}
          </section>

        </div>
      </div>
    </article>
  );
}

function ProjectRow({ project, index, href, onOpen, labels }: { project: Project; index: number; href: string; onOpen: () => void; labels: Portfolio["labels"] }) {
  const visualTravel = [44, 52, 48, 58][index % 4];
  // A plain primary click opens the overlay in place; modified and middle clicks keep native link behaviour (new tab/window).
  const activate = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen();
  };
  return (
    <a className="project-row reveal" href={href} onClick={activate} data-cursor={labels.projectCursor}>
      <span className="project-index scroll-layer" data-scroll-layer data-y="8,0,-10" data-opacity="0.35,1,0.45" data-damping="0.14">0{index + 1}</span>
      <span className="project-copy scroll-layer" data-scroll-layer data-y="16,0,-14" data-opacity="0.3,1,0.4" data-damping="0.2" data-phase="-0.015"><span className="project-title">{project.metadata.title}</span>{project.metadata.description && <span className="project-description">{project.metadata.description}</span>}<span className="project-cta">{`${labels.projectCta} `}<b>↗</b></span></span>
      <span className="project-meta scroll-layer" data-scroll-layer data-y="10,0,-12" data-opacity="0.3,1,0.35" data-damping="0.17" data-phase="-0.03">{project.metadata.category && <span>{project.metadata.category}</span>}{project.metadata.year && <span>{project.metadata.year}</span>}</span>
      <span className="project-visual">
        <span className="project-visual-backdrop scroll-layer" data-scroll-layer data-y={`${-visualTravel * 0.35},0,${visualTravel * 0.35}`} data-scale="1.08,1.04,1.08" data-damping="0.14" aria-hidden="true" />
        <span className="project-art-layer scroll-layer" data-scroll-layer data-y={`${visualTravel},0,${-visualTravel}`} data-x="22,0,-18" data-scale="1.1,1.04,1.1" data-rotate="-1,0,1" data-damping="0.16"><TechnicalVisual visual={project.visual} /></span>
        <span className="project-overlay scroll-layer" data-scroll-layer data-y={`${visualTravel * 1.35},0,${-visualTravel * 1.35}`} data-x="-18,0,24" data-opacity="0.15,0.55,0.12" data-damping="0.14" aria-hidden="true"><i /><b>{labels.projectVisualPrefix}{index + 1}</b></span>
      </span>
    </a>
  );
}

const projectBase = import.meta.env.BASE_URL;

/**
 * The URL is the source of truth for which project the existing DetailOverlay shows. Opening pushes
 * `<base>projects/<slug>`; Close/Escape after an in-page open go back one entry, so Back, Close and Escape agree.
 * A directly loaded project URL has no index entry behind it, so closing replaces the URL with the index and lands on
 * that project's row. Unknown slugs fall back to the index. No scroll, focus or body-lock ownership lives here.
 */
function useProjectRoute(projects: readonly Project[], base: string) {
  const find = useCallback((slug: string | null) => slug === null ? null : projects.find((project) => project.metadata.slug === slug) ?? null, [projects]);
  const [selected, setSelected] = useState<Project | null>(() => typeof location === "undefined" ? null : find(slugFromPath(base, location.pathname)));
  const pendingBack = useRef(false);
  useEffect(() => {
    if (isProjectSpace(base, location.pathname) && !find(slugFromPath(base, location.pathname))) history.replaceState(null, "", `${base}${location.search}`);
    const onPop = () => {
      pendingBack.current = false;
      setSelected(find(slugFromPath(base, location.pathname)));
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [base, find]);
  const open = useCallback((project: Project) => {
    history.pushState({ projectOverlay: true }, "", projectPath(base, project.metadata.slug));
    setSelected(project);
  }, [base]);
  const close = useCallback(() => {
    if (pendingBack.current) return;
    if ((history.state as { projectOverlay?: boolean } | null)?.projectOverlay) {
      pendingBack.current = true;
      history.back();
      return;
    }
    const slug = slugFromPath(base, location.pathname);
    history.replaceState(null, "", `${base}${location.search}`);
    setSelected(null);
    if (slug === null) return;
    const row = document.querySelector<HTMLElement>(`.project-row[href="${CSS.escape(projectPath(base, slug))}"]`);
    row?.parentElement?.scrollIntoView({ block: "start", behavior: "instant" });
    // After DetailOverlay's own cleanup has restored its previous focus (the document, on a direct load).
    requestAnimationFrame(() => row?.focus({ preventScroll: true }));
  }, [base]);
  return { selected, open, close };
}

function Projects({ portfolio, analytics = noAnalytics }: PortfolioProps) {
  const { selected, open, close } = useProjectRoute(portfolio.projects, projectBase);
  useEffect(() => {
    if (!selected) return;
    const previous = document.title;
    document.title = `${selected.metadata.title} — ${portfolio.person.name}`;
    return () => { document.title = previous; };
  }, [selected, portfolio.person.name]);
  return (
    <section className="projects page-section" id="work" data-scroll-scene>
      <SectionHeader {...portfolio.sections.projects} />
      <div className="project-list">
        {portfolio.projects.map((project, index) => <div className="project-track" data-scroll-scene key={project.metadata.slug}><ProjectRow project={project} index={index} href={projectPath(projectBase, project.metadata.slug)} onOpen={() => {open(project); analytics.track({name: "project_open", projectIndex: index});}} labels={portfolio.labels} /></div>)}
      </div>
      <DetailOverlay open={!!selected} onClose={close} label={portfolio.labels.projectOverlay} labels={portfolio.labels.overlay}>
        {selected && <ProjectDetail project={selected} detail={portfolio.projectDetail} labels={portfolio.labels} />}
      </DetailOverlay>
    </section>
  );
}

function experienceStartYear(period: string): string {
  return /\d{4}/.exec(period)?.[0] ?? period;
}

function ExperiencePanel({ entry, onOpenStory, labels }: { entry: ExperienceEntry; onOpenStory: () => void; labels: Portfolio["labels"] }) {
  const isFirstRender = useRef(true);
  const [entered, setEntered] = useState(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setEntered(false);
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [entry.id]);
  return (
    <div className={`experience-panel${entered ? " is-entered" : ""}`}>
      <span className="experience-panel-period">{entry.period}</span>
      <h3 className="experience-panel-company">{entry.company}</h3>
      <p className="experience-panel-role">{entry.role}</p>
      <p className="experience-panel-tech">{entry.tech}</p>
      <p className="experience-panel-description">{entry.description}</p>
      {entry.highlights && entry.highlights.length > 0 && (
        <ul className="experience-panel-highlights">{entry.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
      )}
      <button type="button" className="experience-panel-expand" onClick={onOpenStory} data-cursor={labels.experienceCursor}>{labels.experienceExpand}<b>↗</b></button>
    </div>
  );
}

function Experience({ portfolio }: PortfolioProps) {
  const entries = portfolio.experience;
  const total = entries.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [selected, setSelected] = useState<(typeof portfolio.experience)[number] | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const steps = [...track.querySelectorAll<HTMLElement>("[data-experience-step]")];
    const observer = new IntersectionObserver(
      (observed) => observed.forEach((entry) => {
        if (entry.isIntersecting) setActiveIndex(Number((entry.target as HTMLElement).dataset.experienceStep));
      }),
      { rootMargin: "-50% 0px -50%", threshold: 0 },
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [total]);
  const active = entries[activeIndex];
  const jumpTo = (index: number) => {
    const step = trackRef.current?.querySelector<HTMLElement>(`[data-experience-step="${index}"]`);
    if (step && step.offsetParent !== null) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      step.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    } else {
      setActiveIndex(index);
    }
  };
  return (
    <section className="experience page-section" id="experience" data-scroll-scene>
      <SectionHeader {...portfolio.sections.experience} />
      <div className="experience-track" ref={trackRef} style={{ height: `${total * 100}svh` }}>
        <div className="experience-steps" aria-hidden="true">
          {entries.map((item, index) => <div key={item.id} data-experience-step={index} style={{ height: `${100 / total}%` }} />)}
        </div>
        <div className="experience-sticky">
          <div className="experience-grid">
            <div className="experience-selector" role="group" aria-label={portfolio.labels.experienceTimelineAria}>
              <div className="experience-years-window">
                <div className="experience-years" style={{ "--active-index": activeIndex } as CSSProperties}>
                  {entries.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      className="experience-year"
                      data-distance={index - activeIndex}
                      aria-current={index === activeIndex}
                      onClick={() => jumpTo(index)}
                    >
                      {experienceStartYear(item.period)}
                    </button>
                  ))}
                </div>
              </div>
              <span className="experience-selector-hint">{portfolio.labels.experienceScrollHint}</span>
              <span className="experience-selector-state">0{activeIndex + 1} / 0{total}</span>
            </div>
            <ExperiencePanel entry={active} onOpenStory={() => setSelected(active)} labels={portfolio.labels} />
          </div>
        </div>
      </div>
      <DetailOverlay open={!!selected} onClose={() => setSelected(null)} label={portfolio.labels.experienceOverlay} labels={portfolio.labels.overlay}>
        {selected && <article className="simple-detail"><span>{selected.period}</span><h2>{selected.company}</h2><h3>{selected.role}</h3><p>{selected.description}</p>{selected.story && <div className="simple-detail-story">{selected.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<div><small>{portfolio.labels.experienceTechnologies}</small>{selected.tech}</div></article>}
      </DetailOverlay>
    </section>
  );
}

function Stack({ portfolio }: PortfolioProps) {
  const tiles = layoutStackTiles(portfolio.technologies);
  const [active, setActive] = useState<{ index: number; category: string } | null>(null);
  return (
    <section className="stack page-section" id="stack" data-scroll-scene>
      <SectionHeader {...portfolio.sections.stack} />
      <ul className="stack-field" aria-label={portfolio.sections.stack.eyebrow}>
        {tiles.map((tile) => {
          const motion = stackTileMotion(tile);
          const emphasis = !active ? undefined : tile.index === active.index ? "self" : tile.category === active.category ? "category" : "muted";
          return (
            <li key={tile.index} className="stack-tile reveal" data-scroll-scene data-category={tile.category} data-emphasis={emphasis} style={{ "--span-lg": tile.spans.lg, "--span-md": tile.spans.md, "--span-sm": tile.spans.sm, "--tile-col": tile.column } as CSSProperties}>
              <button
                type="button"
                onMouseEnter={() => setActive({ index: tile.index, category: tile.category })}
                onFocus={() => setActive({ index: tile.index, category: tile.category })}
                onMouseLeave={() => setActive(null)}
                onBlur={() => setActive(null)}
              >
                <span className="stack-tile-motion scroll-layer" data-scroll-layer data-x={motion.x} data-y={motion.y} data-opacity={motion.opacity} data-damping="0.14">
                  <small className="stack-tile-index">{String(tile.index + 1).padStart(2, "0")}</small>
                  <span className="stack-tile-name">{tile.name}</span>
                  <span className="stack-tile-foot"><small className="stack-tile-category">{tile.category}</small><small className="stack-tile-ref">{portfolio.labels.usedIn}<br /><b>{tile.usedIn}</b></small></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PrincipleSelector({ principles, activeIndex, onSelect, aria }: { principles: Portfolio["engineeringPrinciples"]; activeIndex: number; onSelect: (index: number) => void; aria: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(activeIndex);
  const move = (delta: number) => {
    const next = (focusIndex + delta + principles.length) % principles.length;
    setFocusIndex(next);
    refs.current[next]?.focus();
  };
  return (
    <div className="principle-selector" role="tablist" aria-label={aria} aria-orientation="vertical">
      {principles.map((principle, index) => (
        <button
          key={principle.id}
          ref={(el) => { refs.current[index] = el; }}
          type="button"
          role="tab"
          id={`principle-tab-${principle.id}`}
          aria-selected={index === activeIndex}
          aria-controls={`principle-panel-${principle.id}`}
          tabIndex={index === activeIndex ? 0 : -1}
          className="principle-tab"
          onClick={() => { onSelect(index); setFocusIndex(index); }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
            else if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
            else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(index); }
          }}
        >
          <small className="principle-tab-index">0{index + 1}</small>
          <span className="principle-tab-label">{principle.label}</span>
        </button>
      ))}
    </div>
  );
}

function PrincipleContent({ principle }: { principle: EngineeringPrinciple }) {
  const isFirstRender = useRef(true);
  const [entered, setEntered] = useState(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setEntered(false);
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [principle.id]);
  return (
    <div id={`principle-panel-${principle.id}`} role="tabpanel" aria-labelledby={`principle-tab-${principle.id}`} tabIndex={0} className={`principle-content${entered ? " is-entered" : ""}`}>
      <h3 className="principle-statement">{principle.statement}</h3>
      <p className="principle-explanation">{principle.explanation}</p>
      <ul className="principle-evidence">
        {principle.evidence.map((item) => (
          <li key={item.label}>
            <span className="principle-evidence-label">{item.label}</span>
            <span className="principle-evidence-descriptor">{item.descriptor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EducationProgression({ chapters }: { chapters: readonly [EducationChapter, EducationChapter] }) {
  return (
    <div className="education-track" data-scroll-scene>
      <div className="education-sticky">
        <div className="education-grid">
          {chapters.map((chapter, index) => {
            const chapterIndex = index as 0 | 1;
            const motion = educationChapterMotion(chapterIndex);
            return (
              <div key={chapter.id} className="education-chapter scroll-layer" data-scroll-layer data-y={motion.y} data-opacity={motion.opacity} data-damping="0.14">
                <p className="education-chapter-index">0{index + 1} / {chapter.chapterLabel}</p>
                <div className="education-year">
                  <span>{chapter.yearStart}</span>
                  <span className="education-year-rule" aria-hidden="true" />
                  <span>{chapter.yearEnd.slice(-2)}</span>
                </div>
                <h3 className="education-institution">{chapter.institution}</h3>
                <p className="education-subline">{chapter.degreeShort} · {chapter.field}</p>
                <ul className="education-meta">
                  <li><span className="education-meta-label">{chapter.metaPrimary.label}</span><span className="education-meta-value">{chapter.metaPrimary.value}</span></li>
                  <li><span className="education-meta-label">{chapter.metaSecondary.label}</span><span className="education-meta-value">{chapter.metaSecondary.value}</span></li>
                </ul>
              </div>
            );
          })}
          <div className="education-indicator" style={{ "--indicator-height": `${educationIndicatorHeight}px` } as CSSProperties} aria-hidden="true">
            <span className="education-indicator-track" />
            <span className="education-indicator-dot scroll-layer" data-scroll-layer data-y={educationMarkerTravel} data-damping="0.16" />
          </div>
        </div>
      </div>
    </div>
  );
}

function About({ portfolio }: PortfolioProps) {
  const principles = portfolio.engineeringPrinciples;
  const [activeIndex, setActiveIndex] = useState(1);
  const active = principles[activeIndex];
  return (
    <section className="about page-section" id="about" data-scroll-scene>
      <SectionHeader {...portfolio.sections.about} />
      <div className="principle-layout reveal scroll-layer" data-scroll-layer data-y="14,0,-12" data-opacity="0.4,1,0.45">
        <PrincipleSelector principles={principles} activeIndex={activeIndex} onSelect={setActiveIndex} aria={portfolio.labels.principleSelectorAria} />
        <PrincipleContent principle={active} />
      </div>
      <div className="about-education">
        <p className="about-education-label">{portfolio.labels.educationLabel}</p>
        <EducationProgression chapters={portfolio.education} />
      </div>
    </section>
  );
}

function Services({ portfolio, analytics = noAnalytics }: PortfolioProps) {
  const [selected, setSelected] = useState<Capability | null>(null);
  return (
    <section className="services page-section" id="services" data-scroll-scene>
      <SectionHeader {...portfolio.sections.services} />
      <div className="service-list">
        {portfolio.services.map((service, index) => <button className="service-row reveal" data-selected={selected?.id === service.id ? "" : undefined} data-scroll-scene key={service.id} onClick={() => setSelected(service)} data-cursor={portfolio.labels.serviceCursor}><span className="scroll-layer" data-scroll-layer data-x="-6,0,3" data-opacity="0.45,1,0.5">0{index + 1}</span><strong className="scroll-layer" data-scroll-layer data-y="10,0,-8" data-opacity="0.3,1,0.4" data-phase="-0.015">{service.title}</strong><i className="scroll-layer" data-scroll-layer data-x="8,0,-6" data-y="4,0,-6">↗</i></button>)}
      </div>
      <DetailOverlay open={!!selected} onClose={() => setSelected(null)} label={portfolio.labels.serviceOverlay} labels={portfolio.labels.overlay}>
        {selected && <article className="simple-detail"><span>{portfolio.labels.capability}</span><h2>{selected.title}</h2><p>{selected.description}</p>{selected.story && <div className="simple-detail-story">{selected.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<a href={`mailto:${portfolio.contact.email}`} onClick={() => analytics.track({name: "contact_click", kind: "email"})}>{`${portfolio.labels.discussProject} `}<b>↗</b></a></article>}
      </DetailOverlay>
    </section>
  );
}

function Contact({ portfolio, analytics = noAnalytics }: PortfolioProps) {
  return (
    <section className="contact" id="contact" data-scroll-scene>
      <div className="contact-sticky reveal">
        <div className="contact-grid scroll-layer" data-scroll-layer data-y="-80,0,90" data-scale="1.04,1,0.98" data-opacity="0.45,0.9,0.5" data-damping="0.13" aria-hidden="true" />
        <div className="contact-meta reveal-label scroll-layer" data-scroll-layer data-y="12,0,-28" data-opacity="0.4,1,0.5" data-damping="0.19"><span>{portfolio.contact.availability}</span><span>{portfolio.contact.location}</span></div>
        <h2 className="reveal-heading scroll-layer type-parallax" data-scroll-layer data-y="28,0,-24" data-opacity="0.3,1,0.4" data-damping="0.16" data-phase="-0.02">{portfolio.contact.headingLines.map((line, index) => <Fragment key={index}>{line}{index < portfolio.contact.headingLines.length - 1 && <br />}</Fragment>)}</h2>
        <div className={portfolio.contact.calendly ? "contact-actions contact-actions-paired" : "contact-actions"}>
          <a className="contact-action magnetic scroll-layer" data-scroll-layer data-y="16,0,-26" data-opacity="0.35,1,0.4" data-damping="0.2" data-phase="-0.03" href={`mailto:${portfolio.contact.email}`} onClick={() => analytics.track({name: "contact_click", kind: "email"})} data-cursor={portfolio.contact.cursor}>{`${portfolio.contact.email} `}<span aria-hidden="true">↗</span></a>
          {portfolio.contact.calendly && portfolio.contact.booking && <a className="contact-action contact-booking magnetic scroll-layer" data-scroll-layer data-y="16,0,-26" data-opacity="0.35,1,0.4" data-damping="0.2" data-phase="-0.03" href={portfolio.contact.calendly} target="_blank" rel="noopener noreferrer" aria-label={portfolio.contact.booking.accessibleLabel} onClick={() => analytics.track({name: "contact_click", kind: "calendly"})} data-cursor={portfolio.contact.cursor}><div>{portfolio.contact.booking.label}<small>{portfolio.contact.booking.detail}</small></div><span aria-hidden="true">↗</span></a>}
        </div>
        <div className="social-links reveal-meta scroll-layer" data-scroll-layer data-y="14,0,-28" data-opacity="0.4,1,0.5" data-damping="0.2" data-phase="-0.04">{portfolio.contact.socials.map((link) => <a key={link.href} href={link.href} onClick={() => analytics.track({name: "contact_click", kind: "social"})}>{`${link.label} ↗`}</a>)}</div>
      </div>
    </section>
  );
}

function Footer({ portfolio, analytics = noAnalytics }: PortfolioProps) {
  return <footer><span>{`${portfolio.person.name} · ${portfolio.person.role}`}</span><span>{portfolio.footer.statement}{portfolio.resume && <> <a href={portfolio.resume.href.startsWith("/") ? `${import.meta.env.BASE_URL}${portfolio.resume.href.slice(1)}` : portfolio.resume.href} download onClick={() => analytics.track({name: "cv_download"})}>{portfolio.resume.label}</a></>}</span><a href="#top">{portfolio.footer.backToTop}</a></footer>;
}

export default function App({ store = portfolioStore, analytics = noAnalytics }: { store?: PortfolioStore; analytics?: AnalyticsPort } = {}) {
  const portfolio = store.portfolio;
  useMotionSystem();
  return (
    <>
      <ScrollProgress />
      <Cursor />
      <Navigation portfolio={portfolio} analytics={analytics} />
      <main><Hero portfolio={portfolio} /><Projects portfolio={portfolio} analytics={analytics} /><Experience portfolio={portfolio} /><Stack portfolio={portfolio} /><About portfolio={portfolio} /><Services portfolio={portfolio} analytics={analytics} /><Contact portfolio={portfolio} analytics={analytics} /></main>
      <Footer portfolio={portfolio} analytics={analytics} />
    </>
  );
}
