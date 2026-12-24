import { z } from "zod";
import type { Capability, Experience, TechnologyGroup } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, optionalText, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// How I engineer (owner choice, 2026-12-24; designTaskList.md DS2, mockup docs/design/mockups/how-i-engineer): the
// capabilities and the tools merged into one section where every capability points at evidence. The Experience fold
// carousel on the paper ground: one card per capability (its how, the projects and roles that prove it, the tools and
// where each was used); the card in focus opens a detail sheet. Props and registration here; the view
// (CapabilityFoldView.tsx) loads on demand. Copy comes from content (services[].evidence) and these labels.
const props = z.object({
  services: entities<Capability>(),
  projects: entities<PortfolioProjectView>(),
  experience: entities<Experience>(),
  technologies: entities<TechnologyGroup>(),
  /** The section's name, at the top of the detail sheet. */
  kicker: z.object({ index: optionalText, eyebrow: text }).optional(),
  /** Each card's ground in turn (monochrome). */
  tones: z.array(z.enum(["paper", "dark", "tile", "sunken"])).min(1).default(["dark", "tile", "sunken"]),
  labels: z.object({
    capability: text, provenIn: text, with: text, readMore: text, readMoreAbout: text, openProject: text, openRole: text,
    close: text, previous: text, next: text, project: text, role: text,
  }),
  /** This portfolio as evidence (a proof whose ref is "site"): its title, kicker and the link's words. */
  site: z.object({ title: text, kicker: text, go: text }).optional(),
});

export type CapabilityFoldProps = BlockProps<z.infer<typeof props>>;

export const capabilityFold = defineComponent({ props, component: lazyView<CapabilityFoldProps>(() => import("./CapabilityFoldView.tsx")), triggers: ["onProjectOpen", "onRoleOpen", "onSiteOpen"] });
