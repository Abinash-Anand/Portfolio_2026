import { useRef } from "react";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import type { NodeActions } from "../engine/actions.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { ExplodedStack } from "./ExplodedStack.tsx";
import { Media } from "./Media.tsx";
import { ContentsIndex, PartSection, scrollToPart, useActivePart, useSharedTitle } from "./CaseStudyView.tsx";
import { titleFit } from "./titleFit.ts";
import { Frame } from "../primitives/Frame.tsx";
import { CountUp } from "../primitives/CountUp.tsx";
import { WalkthroughPlayer } from "../primitives/WalkthroughPlayer.tsx";

// An event's page (redesign SPEC §2.1 events, §2.5): cover, the challenge, the moments as an exploded stack beside
// their chapters, the outcome and the related project, each listed in the contents index. Empty parts are left out.
// Loaded on demand (EventDetail.tsx).

export type EventDetailViewProps = {
  readonly event: PortfolioEvent;
  readonly events?: readonly PortfolioEvent[];
  readonly projects?: readonly PortfolioProjectView[];
  readonly labels: Portfolio["labels"];
  readonly videoPause?: string;
  readonly actions: NodeActions;
};

function eventDate(event: PortfolioEvent, months: readonly string[]) {
  const [year, month] = event.start.split("-");
  const start = `${months[Number(month) - 1]} ${year}`;
  if (!event.end || event.end.slice(0, 7) === event.start.slice(0, 7)) return start;
  const [endYear, endMonth] = event.end.split("-");
  return endYear === year ? `${months[Number(month) - 1]}–${months[Number(endMonth) - 1]} ${year}` : `${start}–${months[Number(endMonth) - 1]} ${endYear}`;
}

// Event page (B05, makeoverTaskList.md M3.2): cover film in a framed depth layer, a rising title and a facts row; the
// moments timeline draws its line as you scroll; a numeric outcome counts up; the next event's title grows in.
export default function EventDetailView({ event, events = [], projects = [], labels, videoPause, actions }: EventDetailViewProps) {
  const article = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const m = useMotion();
  useSharedTitle(article);
  const l = labels.event;
  const moments = event.moments ?? [];
  const project = event.project ? projects.find((item) => item.metadata.slug === event.project) : undefined;
  const parts = [
    ...(event.challenge?.length ? [{ id: "challenge", label: l.challenge }] : []),
    ...(moments.length ? [{ id: "moments", label: l.moments }, ...moments.map((moment, index) => ({ id: `moment-${index}`, label: moment.title, sub: true }))] : []),
    ...(event.outcome ? [{ id: "outcome", label: l.outcome }] : []),
    ...(project ? [{ id: "related", label: l.related }] : []),
  ];
  const ids = parts.map((part) => part.id);
  const active = useActivePart(article, ids);
  const activeMoment = active?.startsWith("moment-") ? Number(active.slice(7)) : -1;
  const next = events.length > 1 ? events[(events.findIndex((item) => item.slug === event.slug) + 1) % events.length] : undefined;
  const nextPayload = next ? { item: next, index: events.indexOf(next) } : undefined;
  const projectPayload = project ? { item: project, index: projects.indexOf(project) } : undefined;
  const label = [labels.eventKinds[event.kind], eventDate(event, labels.months), event.location].filter(Boolean).join(" · ");
  return (
    <article className="project-detail cs cs-event" ref={article}>
      <header className={cx("cs-cover", event.media && !event.demo && "cs-cover-media")} {...m.scene()}>
        <div>
        <p className="cs-label">{label}</p>
        <h2 className="detail-title cs-event-title" style={titleFit(event.title)}><span className="cs-title-rise">{event.title}</span></h2>
        {event.built && <p className="cs-outcome">{event.built}</p>}
        <dl className="cs-meta">
          {event.role && <><dt>{l.role}</dt><dd>{event.role}</dd></>}
          {event.organizer && <><dt>{l.organizer}</dt><dd>{event.organizer}</dd></>}
        </dl>
        {event.links.length > 0 && <ul className="cs-cover-links">{event.links.map((link) => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{`${link.label} ↗`}</a></li>)}</ul>}
        </div>
        {event.media && !event.demo && <Frame depth travel={32} className="cs-cover-frame"><Media media={event.media} eager controls={!videoPause} pausable={videoPause} className="cs-cover-image" /></Frame>}
      </header>
      {event.demo && <WalkthroughPlayer video={event.demo} label={l.walkthrough} captionsLabel={l.captions} />}
      <div className={cx("cs-body", parts.length === 0 && "cs-body-single")}>
        {parts.length > 0 && <ContentsIndex parts={parts} active={active ?? ids[0]!} label={labels.caseStudy.contents} />}
        <div className="cs-parts">
          {event.challenge && event.challenge.length > 0 && (
            <PartSection id="challenge" title={l.challenge}><div className="cs-prose">{event.challenge.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></PartSection>
          )}
          {moments.length > 0 && (
            <PartSection id="moments" title={l.moments}>
              <div className="cs-stage" ref={stage} {...m.scene()}>
                <div className="cs-stage-visual">
                  <ExplodedStack
                    variant={moments.some((moment) => moment.media) ? "photos" : "layers"}
                    hint={l.momentsHint}
                    active={activeMoment}
                    onSelect={(index) => scrollToPart(stage.current?.querySelector<HTMLElement>(`[data-part="moment-${index}"]`) ?? null)}
                    planes={moments.map((moment, index) => ({
                      key: `${index}-${moment.when}`,
                      content: <>{moment.media && <Media media={moment.media} still decorative className="cs-plane-photo" />}<span className="cs-plane-name">{moment.when}</span>{" "}<span className="cs-plane-title">{moment.title}</span></>,
                    }))}
                  />
                </div>
                <div className="cs-chapters cs-timeline">
                  {moments.map((moment, index) => (
                    <div className="cs-chapter" key={`${index}-${moment.when}`} data-part={`moment-${index}`} data-tier={index} tabIndex={-1}>
                      <p className="cs-chapter-tier">{moment.when}</p>
                      <h4 className="cs-layer-title">{moment.title}</h4>
                      <div className="cs-prose"><p>{moment.text}</p></div>
                      {moment.media && <Media media={moment.media} controls={!videoPause} pausable={videoPause} className="cs-chapter-image" />}
                    </div>
                  ))}
                </div>
              </div>
            </PartSection>
          )}
          {event.outcome && (
            <PartSection id="outcome" title={l.outcome}>
              <p className="cs-event-outcome"><CountUp value={event.outcome.text} /></p>
              <p className="cs-kicker">{labels.evidence[event.outcome.evidence]}</p>
            </PartSection>
          )}
          {project && projectPayload && (
            <PartSection id="related" title={l.related}>
              <p className="cs-related">
                <span><b>{project.metadata.title}</b>{project.metadata.outcome ?? project.metadata.description}</span>
                <a href={actions.href("onProjectOpen", projectPayload)} onClick={actions.link("onProjectOpen", projectPayload)}>{`${l.openProject} →`}</a>
              </p>
            </PartSection>
          )}
        </div>
      </div>
      {next && nextPayload && (
        <p className="cs-next" {...m.scene()}><span>{l.next}</span><a className="cs-next-title scroll-layer" {...m.layer({ y: "48,0,0", scale: "0.7,1,1", damping: "0.16" })} href={actions.href("onNextOpen", nextPayload)} onClick={actions.link("onNextOpen", nextPayload)}>{`${next.title} →`}</a></p>
      )}
    </article>
  );
}
