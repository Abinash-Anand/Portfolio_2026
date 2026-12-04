import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";

// A single "View all" link to a page.
const props = z.object({ label: text, to: z.string().regex(/^\/(?!\/)[^\s\\]*$/, "must be a site path such as /projects") });

function TextLink({ label, to, actions }: BlockProps<z.infer<typeof props>>) {
  const item = { to };
  return <a className="text-link" href={actions.href("onNavigate", { item }) ?? to} onClick={actions.link("onNavigate", { item })}>{label} <span aria-hidden="true">↘</span></a>;
}

export const textLink = defineComponent({ props, component: TextLink, triggers: ["onNavigate"] });
