import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";
import { assetHref } from "../engine/assets.ts";

const props = z.object({
  top: text,
  person: z.object({ name: text, role: text }),
  footer: z.object({ statement: text, backToTop: text }),
  resume: z.object({ label: text, href: text }).nullish(),
});

function Footer({ top, person, footer, resume, actions }: BlockProps<z.infer<typeof props>>) {
  return <footer><span>{`${person.name} · ${person.role}`}</span><span>{footer.statement}{resume && <> <a href={assetHref(resume.href)} download onClick={() => actions.emit("onResumeClick")}>{resume.label}</a></>}</span><a href={`#${top}`}>{footer.backToTop}</a></footer>;
}

export const footer = defineComponent({ props, component: Footer, triggers: ["onResumeClick"] });
