import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";

// The 404 message with a link home.
const props = z.object({ message: text, homeLabel: text });

function NotFound({ message, homeLabel, actions }: BlockProps<z.infer<typeof props>>) {
  const item = { to: "/" };
  return (
    <div className="not-found">
      <p>{message}</p>
      <a className="text-link" href={actions.href("onNavigate", { item }) ?? "/"} onClick={actions.link("onNavigate", { item })}>{homeLabel}</a>
    </div>
  );
}

export const notFound = defineComponent({ props, component: NotFound, triggers: ["onNavigate"] });
