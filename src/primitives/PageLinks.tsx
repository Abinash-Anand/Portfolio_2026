import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";

// A row of links to the other pages. Each link reports `onNavigate` with its item; the node's navigate action decides.
const props = z.object({ label: text, items: z.array(z.object({ label: text, to: z.string().regex(/^\/(?!\/)[^\s\\]*$/, "must be a site path such as /projects") })).min(1), current: z.string().optional() });

function PageLinks({ label, items, current, style, actions }: BlockProps<z.infer<typeof props>>) {
  return (
    <nav className={style?.variant ? `page-links page-links--${style.variant}` : "page-links"} aria-label={label}>
      <ul>
        {items.map((item) => (
          <li key={item.to}>
            <a href={actions.href("onNavigate", { item }) ?? item.to} onClick={actions.link("onNavigate", { item })} aria-current={item.to === current ? "page" : undefined}>{item.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const pageLinks = defineComponent({ props, component: PageLinks, triggers: ["onNavigate"], variants: ["footer"] });
