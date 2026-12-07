import { z } from "zod";
import type { Discipline, Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

type Project = Portfolio["projects"][number];
type Labels = Portfolio["labels"];
export type Mark = { readonly level: "evidence" | "tagged"; readonly text?: string; readonly evidence?: keyof Labels["evidence"] };

/** The mark for each discipline × project, or null. Pure: derived only from the project's tags and highlights. */
export function engineeringMatrix(disciplines: readonly Discipline[], projects: readonly Project[]): (Mark | null)[][] {
  return disciplines.map((discipline) => projects.map((project) => {
    const proof = project.metadata.evidence.find((item) => "discipline" in item && item.discipline === discipline.id && "evidence" in item);
    if (proof && "evidence" in proof) return { level: "evidence", text: proof.text, evidence: proof.evidence };
    return project.metadata.disciplines.includes(discipline.id) ? { level: "tagged" } : null;
  }));
}

// Props and registration; the view (EngineeringMatrixView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  /** Heads the linked projects a discipline is tagged on when it has no written evidence yet (UI/UX pass). Optional
   *  for stored pages, which keep the legend line. */
  taggedLabel: z.string().min(1).optional(),
  disciplines: entities<Discipline>(),
  projects: entities<Project>(),
  labels: entity<Labels>(),
  caption: text,
});

export type EngineeringMatrixProps = BlockProps<z.infer<typeof props>>;

export const engineeringMatrixBlock = defineComponent({ props, component: lazyView<EngineeringMatrixProps>(() => import("./EngineeringMatrixView.tsx")), triggers: ["onItemOpen"] });
