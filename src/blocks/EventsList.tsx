import { z } from "zod";
import type { Portfolio, PortfolioEvent } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (EventsListView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  events: entities<PortfolioEvent>(),
  projects: entities<Portfolio["projects"][number]>(),
  labels: entity<Portfolio["labels"]>(),
  /** Show only the newest `limit` events (home); omitted shows all (the /events page). */
  limit: z.number().int().min(1).optional(),
  /** Show the year once per year group instead of on every row. */
  groupByYear: z.boolean().default(false),
});

export type EventsListProps = BlockProps<z.infer<typeof props>>;

export const eventsList = defineComponent({ props, component: lazyView<EventsListProps>(() => import("./EventsListView.tsx")), triggers: ["onProjectOpen", "onEventOpen"] });
