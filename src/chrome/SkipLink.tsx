import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";

// Skip link (website audit 2026-12-31, WCAG 2.4.1): the first thing a keyboard user reaches; hidden until focused,
// it moves focus past the navigation to the page's main content (<main id="main">).
const props = z.object({ label: text, target: text });

function SkipLink({ label, target }: BlockProps<z.infer<typeof props>>) {
  return <a className="skip-link" href={`#${target}`}>{label}</a>;
}

export const skipLink = defineComponent({ props, component: SkipLink });
