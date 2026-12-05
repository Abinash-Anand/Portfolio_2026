// How complete each part of a project is, counted over what the current site shows (D3.3). Pure, so the editor's tab
// badges and the unit test read the same numbers.

export type Part = { readonly label: string; readonly filled: boolean };
export type Completeness = Record<"essentials" | "story" | "architecture" | "decisions" | "learnings", readonly Part[]>;

/** A value counts as filled when it holds any non-blank text, a number or a boolean `true` somewhere inside it. */
export function filled(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (typeof value === "number") return true;
  if (Array.isArray(value)) return value.some(filled);
  if (value && typeof value === "object") return Object.values(value).some(filled);
  return false;
}

export function completeness(metadata: Record<string, unknown>): Completeness {
  const study = (metadata.caseStudyContent ?? {}) as Record<string, unknown>;
  const part = (label: string, value: unknown): Part => ({ label, filled: filled(value) });
  return {
    essentials: [
      part("Title", metadata.title), part("Summary", metadata.summary), part("Category", metadata.category), part("Role", metadata.role),
      part("Year", metadata.year), part("Stack", metadata.stack), part("Cover image or video", metadata.media), part("Outcome", metadata.outcome), part("Row drawing", metadata.visual),
    ],
    story: [part("Problem", study.problem), part("Context", study.context), part("Your role", study.role), part("Constraints", study.constraints)],
    architecture: [
      part("Layer chapters", metadata.layers), part("Architecture text", study.architecture),
      // The site draws the tiers; without tiers it falls back to the diagrams and the implementation text.
      part("Tiers or diagrams", [metadata.tiers, study.visuals, study.implementation]),
    ],
    decisions: [part("Decisions", study.technicalDecisions), part("Principles", metadata.principles)],
    learnings: [part("Learnings", study.learnings)],
  };
}

export type EventCompleteness = Record<"essentials" | "story" | "moments", readonly Part[]>;

export function eventCompleteness(event: Record<string, unknown>): EventCompleteness {
  const part = (label: string, value: unknown): Part => ({ label, filled: filled(value) });
  return {
    essentials: [part("Title", event.title), part("Organizer", event.organizer), part("Place", event.location), part("Start date", event.start), part("Your role", event.role), part("Cover image", event.media)],
    story: [part("The challenge", event.challenge), part("What you built", event.built), part("Outcome", event.outcome)],
    moments: [part("Moments", event.moments)],
  };
}

export const score = (parts: readonly Part[]) => `${parts.filter((entry) => entry.filled).length}/${parts.length}`;
