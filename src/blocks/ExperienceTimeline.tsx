import { z } from "zod";
import type { Experience as ExperienceEntry, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, optionalText, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (ExperienceTimelineView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  entries: entities<ExperienceEntry>(),
  labels: entity<Portfolio["labels"]>(),
  /** "timeline": the pinned role selector. "planes" (cinematic pass, 2026-12-23): three planes at three speeds, years far
   * back, companies in the middle, role cards up front. "list" (owner choice, 2026-12-24): compact vertical rows in the
   * curved work strip's family, corner crosses on hover and focus, no pin. */
  variant: z.enum(["timeline", "planes", "list", "fold"]).default("timeline"),
  /** "fold" (owner choice, 2026-12-24; designTaskList.md DS1): the curved work scene continues as a folding vertical
   * carousel: one role per screen on a WebGL drum, newest first, folding back over the top as the next unfolds. Reduced
   * motion, short screens and no WebGL get the compact list. The photo blurred behind it, and a photo card's ground. */
  backdrop: optionalText,
  /** "fold": each card's ground in turn (monochrome; "photo" is the backdrop photo). */
  tones: z.array(z.enum(["photo", "paper", "dark", "tile", "sunken"])).min(1).optional(),
  /** "fold": names of the up/down buttons. */
  stepLabels: z.object({ previous: text, next: text }).optional(),
});

export type ExperienceTimelineProps = BlockProps<z.infer<typeof props>>;

export const experienceTimeline = defineComponent({ props, component: lazyView<ExperienceTimelineProps>(() => import("./ExperienceTimelineView.tsx")), triggers: ["onOpenStory"] });
