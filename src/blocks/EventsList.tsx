import { z } from "zod";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";

const props = z.object({
  events: entities<PortfolioEvent>(),
  projects: entities<Portfolio["projects"][number]>(),
  labels: entity<Portfolio["labels"]>(),
  compact: z.boolean().default(false),
});

function EventsList({ events, projects, labels, compact, actions }: BlockProps<z.infer<typeof props>>) {
  const projectTitles = new Map(projects.map((project) => [project.metadata.slug, project.metadata.title]));
  let previousYear = "";
  const visibleEvents = compact ? events.slice(0, 3) : events;
  const externalClick = (href: string) => (click: React.MouseEvent<HTMLAnchorElement>) => {
    if (click.button !== 0 || click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return;
    click.preventDefault();
    actions.emit("onExternal", { item: { href } });
  };
  return (
    <div className="field-log">
      <ol>
        {visibleEvents.map((event) => {
          const year = event.start.slice(0, 4);
          const month = labels.months[Number(event.start.slice(5, 7)) - 1]!.toUpperCase();
          const date = compact || year !== previousYear ? `${month} ${year}` : month;
          previousYear = year;
          const projectTitle = event.project ? projectTitles.get(event.project) : undefined;
          return (
            <li className="field-log-row" key={event.slug}>
              <time className="field-log-date" dateTime={event.start}>{date}</time>
              <div className="field-log-main">
                <h3>{event.title}{event.location ? <span> — {event.location}</span> : null}</h3>
                {event.organizer ? <p className="field-log-organizer">{event.organizer}</p> : null}
                {event.built ? <p>{event.built}</p> : null}
                {event.role ? <p className="field-log-role">{event.role}</p> : null}
                {(event.outcome || event.links.length || projectTitle) && (
                  <div className="field-log-evidence">
                    {event.outcome ? <span>{event.outcome.text} <span className="evidence-label">{labels.evidence[event.outcome.evidence]}</span></span> : null}
                    {event.links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noreferrer" onClick={externalClick(link.href)}>{link.label} ↗</a>)}
                    {projectTitle && event.project ? <a href={actions.href("onProject", { item: { metadata: { slug: event.project } } }) ?? `/projects/${event.project}`} onClick={actions.link("onProject", { item: { metadata: { slug: event.project } } })}>{projectTitle} ↗</a> : null}
                  </div>
                )}
              </div>
              <span className="field-log-kind">{labels.eventKinds[event.kind]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export const eventsList = defineComponent({ props, component: EventsList, triggers: ["onProject", "onExternal"] });
