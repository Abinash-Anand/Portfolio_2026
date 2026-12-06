import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (StackWallView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  groups: entities<Portfolio["technologies"][number]>(),
  label: text,
  usedInLabel: text,
});

export type StackWallProps = BlockProps<z.infer<typeof props>>;

export const stackWall = defineComponent({ props, component: lazyView<StackWallProps>(() => import("./StackWallView.tsx")) });
