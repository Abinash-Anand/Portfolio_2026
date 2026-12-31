import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entity, text } from "../registry/props.ts";
import { lazyView } from "../registry/lazy.tsx";

// Props and registration; the view (ContactView.tsx) loads on demand (src/registry/lazy.tsx).
const props = z.object({
  anchor: text, enter: z.enum(["rise"]).optional(), contact: entity<Portfolio["contact"]>(),
  /** The CV (website audit 2026-12-31): a download next to email and booking, when one is uploaded. */
  resume: z.object({ label: text, href: text }).nullish(),
});

export type ContactProps = BlockProps<z.infer<typeof props>>;

export const contact = defineComponent({ props, component: lazyView<ContactProps>(() => import("./ContactView.tsx")), triggers: ["onEmailClick", "onBookingClick", "onSocialClick", "onResumeClick"] });
