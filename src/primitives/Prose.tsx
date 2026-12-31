import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Plain text sections (website audit 2026-12-31: Impressum and privacy pages): an optional heading and paragraphs
// per section. In `body` a blank line starts a new paragraph and a single line break stays a line break (addresses).
// No markup is interpreted. The view (ProseView.tsx) loads on demand.
const props = z.object({ sections: z.array(z.object({ heading: text.optional(), body: text })) });

export type ProseProps = BlockProps<z.infer<typeof props>>;

export const prose = defineComponent({ props, component: lazyView<ProseProps>(() => import("./ProseView.tsx")) });
