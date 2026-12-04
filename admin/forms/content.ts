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
];

/** Project list and case-study opening copy, edited with the same shared metadata schema as the API. */
export const projectFields: readonly Spec[] = [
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
