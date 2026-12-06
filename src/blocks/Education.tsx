import type { CSSProperties } from "react";
import { z } from "zod";
import type { EducationChapter } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (EducationView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  label: text,
  chapters: entities<EducationChapter>().refine((chapters) => chapters.length === 2, "exactly two chapters"),
});

export type EducationProps = BlockProps<z.infer<typeof props>>;

export const education = defineComponent({ props, component: lazyView<EducationProps>(() => import("./EducationView.tsx")) });
