import { z } from "zod";
import type { Portfolio, PortfolioResult } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

type Project = Portfolio["projects"][number];
type Experience = Portfolio["experience"][number];

// Props and registration; the view (NumbersFirstView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  eyebrow: text,
  title: text,
  results: entities<PortfolioResult>(),
  projects: entities<Project>(),
  experience: entities<Experience>(),
  /** How many results to show, in content order (the owner puts the strongest first). */
  limit: z.number().int().min(1).max(12).default(6),
  /** Leave out a project's number that the index hero already shows. */
  skipHeroNumbers: z.boolean().default(false),
});

export type NumbersFirstProps = BlockProps<z.infer<typeof props>>;

export const numbersFirst = defineComponent({ props, component: lazyView<NumbersFirstProps>(() => import("./NumbersFirstView.tsx")), triggers: ["onProjectOpen", "onExperienceOpen"] });
