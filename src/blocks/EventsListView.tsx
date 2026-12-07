import type { CSSProperties } from "react";
import { cx, useMotion } from "../engine/motion.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { Media } from "./Media.tsx";
import type { EventsListProps } from "./EventsList.tsx";

// Field log (B05, makeoverTaskList.md M2.4): one card per event, newest first, and the whole card opens the event page
// (the title link stretches over it; the project and outside links sit above it and keep their own targets). The
// photo sits left; on hover or focus it eases in and the event's moments slide up over it. Cards enter one after
// another. An event without a photo or moments is a text card. Phones: full-width cards, the first moment under the photo.

export default function EventsList({ events, projects, labels, limit, groupByYear, actions }: EventsListProps) {
  const m = useMotion();
  const shown = limit ? events.slice(0, limit) : events;
  if (shown.length === 0) return null;
  return (
    <ol className={cx("events-list", shown.length === 1 && "events-list--single")}>
      {shown.map((event, position) => {
        const [year, month] = event.start.split("-");
        const firstOfYear = position === 0 || shown[position - 1]!.start.slice(0, 4) !== year;
        const project = event.project ? projects.find((entry) => entry.metadata.slug === event.project) : undefined;
        const payload = project ? { item: project, index: projects.indexOf(project) } : undefined;
        const href = actions.href("onEventOpen", { item: event, index: position });
        const date = `${labels.months[Number(month) - 1]} ${year}`;
        const moments = event.moments ?? [];
        const credits = [event.built, event.role, event.organizer && `${labels.event.organizer} ${event.organizer}`].filter(Boolean).join(" · ");
        return (
          <li key={event.slug} className={cx("event-row", m.reveal, event.media ? "has-photo" : "no-photo")} style={{ "--i": position } as CSSProperties} {...m.scene()}>
            {groupByYear && firstOfYear && <span className="event-year">{year}</span>}
            {event.media && (
              <div className="event-photo">
                <span className="event-photo-zoom scroll-layer" {...m.layer({ y: "-28,0,28", scale: "1.14,1,1.04", damping: "0.16" })}><Media media={event.media} decorative className="event-photo-media" /></span>
                {moments.length > 0 && (
                  <div className="event-moments" aria-hidden="true">
                    <p className="event-moments-label">{labels.event.moments}</p>
                    {moments.slice(0, 3).map((moment) => <p key={`${moment.when}-${moment.title}`}><b>{moment.when}</b> {moment.title}</p>)}
                  </div>
                )}
              </div>
            )}
            <div className="event-body">
              <div className="event-top">
                <span className="event-date"><time dateTime={event.start}>{date}</time>{event.location && ` · ${event.location}`}</span>
                <span className="event-kind">{labels.eventKinds[event.kind]}</span>
              </div>
              <h3 className="event-title">
                {href
                  ? <a className="event-title-link" href={href} onClick={(click) => { if (click.button === 0 && !click.metaKey && !click.ctrlKey && !click.shiftKey && !click.altKey) rememberSharedTitle(click.currentTarget.querySelector(".event-title-text")); actions.link("onEventOpen", { item: event, index: position })(click); }}><span className="event-title-text">{event.title}</span></a>
                  : event.title}
              </h3>
              {credits && <p className="event-credits">{credits}</p>}
              {moments[0] && <p className="event-first-moment"><b>{moments[0].when}</b> {moments[0].title}</p>}
              {(event.outcome || project || event.links.length > 0) && (
                <p className="event-outcome">
                  {event.outcome && <span>{event.outcome.text}</span>}
                  {event.outcome && <span className="evidence-label">{labels.evidence[event.outcome.evidence]}</span>}
                  {project && payload && <a className="text-link" href={actions.href("onProjectOpen", payload)} onClick={actions.link("onProjectOpen", payload)}>{project.metadata.title} <span aria-hidden="true">↘</span></a>}
                  {event.links.map((link) => <a key={link.href} className="text-link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label} <span aria-hidden="true">↗</span></a>)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
