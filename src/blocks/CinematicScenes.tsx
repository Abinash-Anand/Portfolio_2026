import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, entity, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Cinematic scenes (2026-12-23; the owner's approved cinematic prototype). Three pinned camera moves, each a registered
// block used from the home page JSON. Props and registration here; the views (CinematicScenesView.tsx) load on demand.

/** Zoom-through: a framed case study opens to the full screen; its drawing settles while the title and facts arrive. */
const caseZoomProps = z.object({
  project: entity<PortfolioProjectView>(),
  heading: text,
  label: text,
  factLabels: z.strictObject({ stack: text, role: text }),
  labels: entity<Portfolio["labels"]>(),
});
export type CaseZoomProps = BlockProps<z.infer<typeof caseZoomProps>>;
export const caseZoom = defineComponent({ props: caseZoomProps, component: lazyView<CaseZoomProps>(() => import("./CinematicScenesView.tsx").then((module) => ({ default: module.CaseZoom }))), triggers: ["onItemOpen"] });

/** Fly-through: the camera flies through the tools at different depths; the line lands as the field clears. */
const stackFlythroughProps = z.object({
  groups: entities<Portfolio["technologies"][number]>(),
  label: text,
  title: text,
});
export type StackFlythroughProps = BlockProps<z.infer<typeof stackFlythroughProps>>;
export const stackFlythrough = defineComponent({ props: stackFlythroughProps, component: lazyView<StackFlythroughProps>(() => import("./CinematicScenesView.tsx").then((module) => ({ default: module.StackFlythrough }))) });

/** Split wipe: the portrait wipes open under a drifting halftone, the statement lights up word by word, then either the
 * About notes (a sentence and a short list, when `items` is given) or the figures from featured projects rise. */
const aboutWipeProps = z.object({
  label: text,
  person: entity<Portfolio["person"]>(),
  statement: text,
  projects: entities<PortfolioProjectView>().optional(),
  productsLabel: text.optional(),
  note: text.optional(),
  itemsLabel: text.optional(),
  items: z.array(text).optional(),
});
export type AboutWipeProps = BlockProps<z.infer<typeof aboutWipeProps>>;
export const aboutWipe = defineComponent({ props: aboutWipeProps, component: lazyView<AboutWipeProps>(() => import("./CinematicScenesView.tsx").then((module) => ({ default: module.AboutWipe }))) });
