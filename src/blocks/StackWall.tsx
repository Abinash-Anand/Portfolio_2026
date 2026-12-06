import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, optionalText, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (StackWallView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  groups: entities<Portfolio["technologies"][number]>(),
  label: text,
  usedInLabel: text,
  /** Filter chips (B06, M2.5): the label of the chip that shows every category. Without it there are no chips. */
  allLabel: optionalText,
  /** Projects, so the "used in" card can name and link them (M2.5). Optional for pages stored before it. */
  projects: entities<PortfolioProjectView>().optional(),
});

export type StackWallProps = BlockProps<z.infer<typeof props>>;

export const stackWall = defineComponent({ props, component: lazyView<StackWallProps>(() => import("./StackWallView.tsx")), triggers: ["onProjectOpen"] });
