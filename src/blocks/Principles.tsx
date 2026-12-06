import { z } from "zod";
import type { EngineeringPrinciple } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (PrinciplesView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  principles: entities<EngineeringPrinciple>(),
  label: text,
  /** Which principle is selected first (0-based). */
  initialIndex: z.number().int().min(0),
});

export type PrinciplesProps = BlockProps<z.infer<typeof props>>;

export const principles = defineComponent({ props, component: lazyView<PrinciplesProps>(() => import("./PrinciplesView.tsx")) });
