import { z } from "zod";
import type { Experience as ExperienceEntry, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (ExperienceTimelineView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  entries: entities<ExperienceEntry>(),
  labels: entity<Portfolio["labels"]>(),
  /** "timeline": the pinned role selector. "planes" (cinematic pass, 2026-12-23): three planes at three speeds, years far
   * back, companies in the middle, role cards up front. */
  variant: z.enum(["timeline", "planes"]).default("timeline"),
});

export type ExperienceTimelineProps = BlockProps<z.infer<typeof props>>;

export const experienceTimeline = defineComponent({ props, component: lazyView<ExperienceTimelineProps>(() => import("./ExperienceTimelineView.tsx")), triggers: ["onOpenStory"] });
