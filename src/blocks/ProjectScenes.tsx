import { z } from "zod";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, optionalText, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Products on home (B02A, makeoverTaskList.md M2.2): one pinned scene per project. The Projects page keeps the row
// list (project_list). Props and registration here; the view (ProjectScenesView.tsx) loads on demand.
const props = z.object({
  projects: entities<PortfolioProjectView>(),
  labels: entity<Portfolio["labels"]>(),
  /** Pin length of each scene in screen heights (svh). */
  length: z.number().int().min(100).max(400).default(200),
  /** "scenes": one pinned scene per project. "dolly" (cinematic pass, 2026-12-23): one dark pinned scene that travels
   * sideways through every project, with an outline word sliding the other way behind the panels. "curve" (owner
   * choice, 2026-12-24): the products on a curved, lens-like WebGL strip that bends with scroll speed, plus a grid view. */
  variant: z.enum(["scenes", "dolly", "curve"]).default("scenes"),
  /** The outline word behind the dolly. */
  backword: text.optional(),
  /** "curve": the photo blurred behind the strip. */
  backdrop: optionalText,
  /** "curve": names of the step buttons (copy stays in JSON). The carousel/grid switch and its `viewLabels` are gone
   * (owner, DS3); a page that still sends them is fine, unknown props are dropped. */
  stepLabels: z.object({ previous: text, next: text }).optional(),
  /** "curve": events in the same carousel behind a Products · Events switch (owner, 2026-12-24); the switch's names and
   * the step buttons' names while events show. */
  events: entities<PortfolioEvent>().optional(),
  sourceLabels: z.object({ group: text, products: text, events: text, previous: text, next: text }).optional(),
});

export type ProjectScenesProps = BlockProps<z.infer<typeof props>>;

export const projectScenes = defineComponent({ props, component: lazyView<ProjectScenesProps>(() => import("./ProjectScenesView.tsx")), triggers: ["onItemOpen", "onEventOpen"] });
