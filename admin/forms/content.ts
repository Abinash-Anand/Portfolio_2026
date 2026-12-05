import type { Spec } from "./spec";
import { evidenceOptions } from "./sections.ts";

// Specs for events and for a project's case-study chapters (lowLevelArchitecture.md §12.4).

export const eventKinds = [["hackathon", "Hackathon"], ["talk", "Talk"], ["competition", "Competition"], ["workshop", "Workshop"], ["other", "Other"]] as const;

export const eventFields: readonly Spec[] = [
  { kind: "select", key: "kind", label: "Kind", options: eventKinds },
  { kind: "text", key: "title", label: "Title" },
  { kind: "text", key: "organizer", label: "Organizer", optional: true },
  { kind: "text", key: "location", label: "Place", optional: true },
  { kind: "date", key: "start", label: "Start date" },
  { kind: "date", key: "end", label: "End date", hint: "Leave empty for a one-day event.", optional: true },
  { kind: "text", key: "role", label: "Your role", optional: true },
  { kind: "textarea", key: "built", label: "What you built or presented", optional: true },
  { kind: "group", key: "outcome", label: "Outcome", optional: () => ({ text: "", evidence: "author_reported" }), fields: [
    { kind: "text", key: "text", label: "Result", hint: "e.g. 1st place, finalist, talk recording." },
    { kind: "select", key: "evidence", label: "Evidence", options: evidenceOptions },
  ] },
  { kind: "list", key: "links", label: "Links", title: "label", empty: () => ({ label: "", href: "" }), fields: [{ kind: "text", key: "label", label: "Label" }, { kind: "url", key: "href", label: "Link" }] },
  { kind: "select", key: "project", label: "Related project", options: [], optional: true },
  { kind: "refs", key: "disciplines", label: "Disciplines", source: "disciplines", optional: true },
  { kind: "media", key: "media", label: "Cover image", hint: "Shown in the hover preview and at the top of the event page.", optional: true },
  { kind: "lines", key: "challenge", label: "The challenge", hint: "What the event asked for. One paragraph per line.", optional: true },
  { kind: "list", key: "moments", label: "Moments", title: "title", empty: () => ({ when: "", title: "", text: "" }), fields: [
    { kind: "text", key: "when", label: "When", hint: "e.g. Fri 18:00, Week 2, Demo day." },
    { kind: "text", key: "title", label: "Title" },
    { kind: "textarea", key: "text", label: "What happened" },
    { kind: "media", key: "media", label: "Photo", optional: true },
  ] },
];

/** Project list and case-study opening copy, edited with the same shared metadata schema as the API. */
export const projectFields: readonly Spec[] = [
  { kind: "media", key: "media", label: "Cover image", hint: "Shown in the hover preview and at the top of the case study.", optional: true },
  { kind: "textarea", key: "outcome", label: "Outcome", hint: "One sentence describing what this project achieves.", optional: true },
  { kind: "group", key: "result", label: "Headline result", hint: "A measured result from this project's existing evidence.", optional: () => ({ value: "", label: "" }), fields: [
    { kind: "text", key: "value", label: "Value" },
    { kind: "text", key: "label", label: "Label" },
  ] },
];

const prose = (key: string, label: string): Spec => ({
  kind: "group", key, label, optional: () => ({ paragraphs: [""] }), fields: [
    { kind: "text", key: "title", label: "Title", optional: true },
    { kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." },
  ],
});
const proseList = (key: string, label: string): Spec => ({
  kind: "list", key, label, title: "title", empty: () => ({ title: "", paragraphs: [""] }), fields: [
    { kind: "text", key: "title", label: "Title", optional: true },
    { kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." },
  ],
});

/** The case study's chapters as forms. Diagrams, results and links stay JSON (structured, rarely edited). */
export const caseStudyFields: readonly Spec[] = [
  prose("overview", "Overview"), prose("context", "Context"), prose("problem", "Problem"), prose("role", "Your role"),
  proseList("constraints", "Constraints"), prose("architecture", "Architecture"),
  { kind: "list", key: "technicalDecisions", label: "Decisions", title: "title", empty: () => ({ id: "", title: "", decision: { paragraphs: [""] } }), fields: [
    { kind: "text", key: "id", label: "Short id" },
    { kind: "text", key: "title", label: "Title" },
    { kind: "group", key: "decision", label: "Decision", fields: [{ kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." }] },
    { kind: "lines", key: "constraints", label: "Constraints", hint: "One per line.", optional: true },
    prose("rationale", "Why"),
    { kind: "list", key: "alternatives", label: "Alternatives", title: "approach", empty: () => ({ approach: "", tradeOff: "" }), fields: [{ kind: "text", key: "approach", label: "Approach" }, { kind: "text", key: "tradeOff", label: "Trade-off" }] },
    prose("implementation", "Implementation"),
    { kind: "json", key: "result", label: "Result", optional: true },
    prose("learning", "Learning"),
  ] },
  prose("implementation", "Implementation"), proseList("challenges", "Challenges"), proseList("learnings", "Learnings"),
  { kind: "json", key: "results", label: "Results", optional: true },
  { kind: "json", key: "visuals", label: "Diagrams and visuals", optional: true },
  { kind: "json", key: "links", label: "Links", optional: true },
];

/** Architecture tiers, layer chapters and principles of the case study (redesign SPEC §2.1, §2.5). */
export const architectureFields: readonly Spec[] = [
  { kind: "list", key: "layers", label: "Layer chapters", title: "name", empty: () => ({ id: "", name: "", title: "", what: "" }), fields: [
    { kind: "text", key: "id", label: "Short id", hint: "Lowercase, e.g. frontend. Tier components open this chapter by its id." },
    { kind: "text", key: "name", label: "Name", hint: "e.g. Frontend, Backend, Data." },
    { kind: "text", key: "title", label: "Heading", hint: "e.g. Next.js dashboard." },
    { kind: "textarea", key: "what", label: "What it does" },
    { kind: "chips", key: "stack", label: "Stack", optional: true },
    { kind: "lines", key: "points", label: "Key points", hint: "One per line.", optional: true },
    { kind: "textarea", key: "code", label: "Code sample", optional: true },
  ] },
  { kind: "list", key: "tiers", label: "Architecture tiers", title: "name", empty: () => ({ name: "", components: [{ label: "" }] }), fields: [
    { kind: "text", key: "name", label: "Tier", hint: "Top first: Presentation, Application, Data, Delivery." },
    { kind: "list", key: "components", label: "Components", title: "label", empty: () => ({ label: "" }), fields: [
      { kind: "text", key: "label", label: "Component" },
      { kind: "text", key: "detail", label: "Detail", hint: "e.g. controller → service → repository.", optional: true },
      { kind: "text", key: "layer", label: "Opens layer", hint: "The short id of its layer chapter.", optional: true },
    ] },
    { kind: "text", key: "link", label: "Connection to the tier below", hint: "e.g. REST · HTTPS / JSON.", optional: true },
    { kind: "toggle", key: "infra", label: "Infrastructure tier (drawn dashed)" },
  ] },
  { kind: "list", key: "principles", label: "Principles", title: "statement", empty: () => ({ statement: "", where: "", evidence: "" }), fields: [
    { kind: "text", key: "statement", label: "Principle" },
    { kind: "text", key: "where", label: "Where applied", hint: "e.g. Backend, API." },
    { kind: "textarea", key: "evidence", label: "Evidence in this project" },
  ] },
];
