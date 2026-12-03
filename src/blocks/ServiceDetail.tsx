import { z } from "zod";
import type { Capability } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity, text } from "../registry/props.ts";

const props = z.object({ service: entity<Capability>(), kicker: text, email: text, cta: text });

function ServiceDetail({ service, kicker, email, cta, actions }: BlockProps<z.infer<typeof props>>) {
  return <article className="simple-detail"><span>{kicker}</span><h2>{service.title}</h2><p>{service.description}</p>{service.story && <div className="simple-detail-story">{service.story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}<a href={`mailto:${email}`} onClick={() => actions.emit("onEmailClick")}>{`${cta} `}<b>↗</b></a></article>;
}

export const serviceDetail = defineComponent({ props, component: ServiceDetail, triggers: ["onEmailClick"] });
