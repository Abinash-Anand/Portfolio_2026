import { z } from "zod";
import { EventSchema, PortfolioDocumentSchema, ProjectMetadataSchema } from "../../../../src/schema/content.ts";
import type { Spec } from "../../../../admin/forms/spec.ts";
import { architectureFields, caseStudyFields, eventFields, principleFields, projectFields } from "../../../../admin/forms/content.ts";
import { sectionForms } from "../../../../admin/forms/sections.ts";
import { SECTION_KEYS } from "../content/content.service.ts";

// What an agent reads before drafting (D1.2/D1.3): the rules, where each field shows on the site (the same hints the
// dashboard shows the owner, from admin/forms) and the exact JSON Schema the API validates against.

export const RULES = `You are drafting content for the owner's portfolio website through its dashboard API.

What you can do: read published content and drafts; save drafts of projects, events and site sections.
What you cannot do: publish, delete, upload files, show or hide projects, or change settings. The owner reviews every
draft in the dashboard and decides what goes live.
Media (\`media\`, the preview/cover, and \`demo\`, a walkthrough video of up to 2 min) are uploaded by the owner; keep them as they are in drafts.

Honesty rules (the API enforces the first two):
1. Every save names its sources: the files and commits (or URLs) you read. They stay beside the draft for the owner's
   review and are never published.
2. Never mark evidence as "verified". Use "author_reported" for claims the owner made and "prototype" for unshipped
   work; only the owner verifies.
3. Write only what the sources support. No invented numbers, users, customers, awards or results. If something is not
   documented, leave the field out: empty parts are simply not shown on the site.
4. Keep the owner's voice: plain, specific, first person where the site already uses it. Short paragraphs.
5. Prefer editing the current draft (get_* returns it) over starting again, and keep fields you did not research.

Workflow: call get_content_guide for the part you edit, read the current content with get_*, then save with
save_*_draft. A refusal names the field path and the reason; fix that field and save again.`;

type Line = { path: string; label: string; hint?: string };
function describe(specs: readonly Spec[], base: string[] = []): Line[] {
  return specs.flatMap((spec): Line[] => {
    const path = spec.key === "" ? base : [...base, spec.key];
    const own: Line[] = spec.label ? [{ path: path.join(".") || "(whole value)", label: spec.label, hint: spec.hint }] : [];
    const children = "fields" in spec ? describe(spec.fields, spec.kind === "list" ? [...path, "[]"] : path) : [];
    const variants = spec.kind === "variant" ? spec.variants.flatMap((variant) => describe(variant.fields, [...path, `(${spec.discriminant}=${variant.value})`])) : [];
    return [...own, ...children, ...variants];
  });
}
const lines = (entries: Line[]) => entries.map((entry) => `- ${entry.path}: ${entry.label}${entry.hint ? ` — ${entry.hint}` : ""}`).join("\n");

export const GUIDE_PARTS = ["project", "event", ...SECTION_KEYS] as const;
export type GuidePart = (typeof GUIDE_PARTS)[number];

const jsonSchema = (schema: z.ZodType) => z.toJSONSchema(schema, { unrepresentable: "any", io: "input" });

export function guide(part: GuidePart | undefined): Record<string, unknown> {
  if (!part) return { rules: RULES, parts: GUIDE_PARTS, sections: sectionForms.map((form) => ({ key: form.key, title: form.title, shownOn: form.shownOn })) };
  if (part === "project") {
    return {
      rules: RULES,
      fields: lines([...describe(projectFields), ...describe(architectureFields), ...describe(principleFields), ...describe(caseStudyFields, ["caseStudyContent"])]),
      notes: "Also: summary, category, kicker, role, year, stack (array of strings), highlights, disciplines. caseStudyContent.projectSlug must equal the project's slug. A new slug creates a hidden project; only the owner can show it.",
      schema: jsonSchema(ProjectMetadataSchema),
    };
  }
  if (part === "event") return { rules: RULES, fields: lines(describe(eventFields)), notes: "slug must equal the event's slug. A new event is a draft until the owner publishes.", schema: jsonSchema(EventSchema) };
  const form = sectionForms.find((entry) => entry.key === part);
  return {
    rules: RULES,
    title: form?.title, shownOn: form?.shownOn,
    fields: form ? lines(describe([form.root])) : undefined,
    schema: jsonSchema((PortfolioDocumentSchema.shape as Record<string, z.ZodType>)[part]!),
  };
}
