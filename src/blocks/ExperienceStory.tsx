import { z } from "zod";
import type { Experience as ExperienceEntry } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity, text } from "../registry/props.ts";

const props = z.object({ entry: entity<ExperienceEntry>(), technologiesLabel: text });

function ExperienceStory({ entry, technologiesLabel }: BlockProps<z.infer<typeof props>>) {
  return <article className="simple-detail"><span>{entry.period}</span><h2>{entry.company}</h2><h3>{entry.role}</h3><p>{entry.description}</p>{entry.story && <div className="simple-detail-story">{entry.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<div><small>{technologiesLabel}</small>{entry.tech}</div></article>;
}

export const experienceStory = defineComponent({ props, component: ExperienceStory });
