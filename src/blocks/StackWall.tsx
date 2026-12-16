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
  /** "matrix": the 3D tactile matrix with the "used in" inspector (StackMatrixView.tsx, 2026-12-16). Needs `matrix`. */
  variant: z.enum(["wall", "matrix"]).optional(),
  /** The matrix's words (labels, status, legend, depth tags). Without them the wall is shown. */
  matrix: z.strictObject({
    core: text, breadth: text, coreDepth: text, baseDepth: text, dependencies: text, systems: text,
    locked: text, live: text, reset: text, legendCore: text, legendBreadth: text,
    zActive: text, zFilter: text, zCore: text, zBase: text, linked: text, more: text, less: text,
  }).optional(),
});

export type StackWallProps = BlockProps<z.infer<typeof props>>;

const Wall = lazyView<StackWallProps>(() => import("./StackWallView.tsx"));
const Matrix = lazyView<StackWallProps>(() => import("./StackMatrixView.tsx"));
const StackWall = (props: StackWallProps) => (props.variant === "matrix" && props.matrix ? <Matrix {...props} /> : <Wall {...props} />);

export const stackWall = defineComponent({ props, component: StackWall, triggers: ["onProjectOpen"] });
