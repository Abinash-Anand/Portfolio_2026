import { z } from "zod";
import type { Experience as ExperienceEntry } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity, text } from "../registry/props.ts";
import { statOf } from "./statChips.ts";

// The experience story pop-up (B00 rules, makeoverTaskList.md M3.3): the company rises from a mask, the parts follow,
// highlights with a leading figure are stat chips, the technologies are chips.
const props = z.object({ entry: entity<ExperienceEntry>(), technologiesLabel: text });

function ExperienceStory({ entry, technologiesLabel }: BlockProps<z.infer<typeof props>>) {
  const stats = entry.highlights?.map(statOf) ?? [];
  const technologies = entry.tech.split(/\s*·\s*/).filter(Boolean);
  return (
    <article className="simple-detail">
      <span>{entry.period}</span>
      <h2><span className="cs-title-rise">{entry.company}</span></h2>
      <h3>{entry.role}</h3>
      <p>{entry.description}</p>
      {stats.length > 0 && (stats.every(Boolean)
        ? <ul className="experience-stats simple-detail-stats">{stats.map((item) => <li key={`${item!.value}${item!.label}`}><b>{item!.value}</b><span>{item!.label}</span></li>)}</ul>
        : <ul className="simple-detail-lines">{entry.highlights!.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>)}
      {entry.story && <div className="simple-detail-story">{entry.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
      <div><small>{technologiesLabel}</small><ul className="simple-detail-chips">{technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul></div>
    </article>
  );
}

export const experienceStory = defineComponent({ props, component: ExperienceStory });
