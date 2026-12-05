import { z } from "zod";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import { cx, useMotion } from "../engine/motion.ts";
import { FloatingPreview, useFloatingPreview } from "./FloatingPreview.tsx";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { Media } from "./Media.tsx";

// Field log (SCHEMA_DRIVEN_ARCHITECTURE.md §8.2): dated, ruled rows, newest first. Dates are a real sequence, so they
// are the marker. Only the explicit links are interactive; a related project opens its case study (`onProjectOpen`).

const props = z.object({
  events: entities<PortfolioEvent>(),
  projects: entities<Portfolio["projects"][number]>(),
  labels: entity<Portfolio["labels"]>(),
  /** Show only the newest `limit` events (home); omitted shows all (the /events page). */
  limit: z.number().int().min(1).optional(),
  /** Show the year once per year group instead of on every row. */
  groupByYear: z.boolean().default(false),
});

function EventsList({ events, projects, labels, limit, groupByYear, actions }: BlockProps<z.infer<typeof props>>) {
  const m = useMotion();
  const { open, handlers } = useFloatingPreview();
  const shown = limit ? events.slice(0, limit) : events;
  const active = open && shown.find((event) => event.slug === open.key);
  if (shown.length === 0) return null;
  return (
    <ol className="events-list">
      {shown.map((event, position) => {
        const [year, month] = event.start.split("-");
        const firstOfYear = position === 0 || shown[position - 1]!.start.slice(0, 4) !== year;
        const project = event.project ? projects.find((entry) => entry.metadata.slug === event.project) : undefined;
        const payload = project ? { item: project, index: projects.indexOf(project) } : undefined;
        return (
          <li key={event.slug} className={cx("event-row", m.reveal)} {...m.scene()} {...(event.moments?.length || event.media ? handlers(event.slug) : {})}>
            <span className="event-date">
              <time dateTime={event.start}>{labels.months[Number(month) - 1]}{groupByYear ? null : ` ${year}`}</time>
              {groupByYear && firstOfYear && <span className="event-year">{year}</span>}
            </span>
            <div className="event-body">
              <h3 className="event-title">
                {actions.href("onEventOpen", { item: event, index: position })
                  ? <a className="event-title-link" href={actions.href("onEventOpen", { item: event, index: position })} onClick={(click) => { if (click.button === 0 && !click.metaKey && !click.ctrlKey && !click.shiftKey && !click.altKey) rememberSharedTitle(click.currentTarget.querySelector(".event-title-text")); actions.link("onEventOpen", { item: event, index: position })(click); }}><span className="event-title-text">{event.title}</span></a>
                  : event.title}
                {event.location && <span className="event-place">{` — ${event.location}`}</span>}
              </h3>
              {event.built && <p>{event.built}</p>}
              {(event.outcome || project || event.links.length > 0) && (
                <p className="event-outcome">
                  {event.outcome && <span>{event.outcome.text}</span>}
                  {event.outcome && <span className="evidence-label">{labels.evidence[event.outcome.evidence]}</span>}
                  {project && payload && <a className="text-link" href={actions.href("onProjectOpen", payload)} onClick={actions.link("onProjectOpen", payload)}>{project.metadata.title} <span aria-hidden="true">↘</span></a>}
                  {event.links.map((link) => <a key={link.href} className="text-link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label} <span aria-hidden="true">↗</span></a>)}
                </p>
              )}
            </div>
            <span className="event-kind">{labels.eventKinds[event.kind]}</span>
          </li>
        );
      })}
      {active && (
        <FloatingPreview open={open}>
          {active.media && <Media media={active.media} eager className="preview-media" />}
          {active.moments && active.moments.length > 0 && <ol className="preview-tiers">
            {active.moments?.map((moment) => (
              <li key={`${moment.when}-${moment.title}`} className="preview-tier"><span className="preview-tier-name">{moment.when}</span><span className="preview-tier-parts">{moment.title}</span></li>
            ))}
          </ol>}
          {active.built && <p className="preview-foot"><span>{active.built}</span></p>}
        </FloatingPreview>
      )}
    </ol>
  );
}

export const eventsList = defineComponent({ props, component: EventsList, triggers: ["onProjectOpen", "onEventOpen"] });
