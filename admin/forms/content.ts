import type { Spec } from "./spec.ts";
import { drawingSpec, evidenceOptions } from "./sections.ts";

// Specs for events and for a project's case-study chapters (lowLevelArchitecture.md §12.4).

export const eventKinds = [["hackathon", "Hackathon"], ["talk", "Talk"], ["competition", "Competition"], ["workshop", "Workshop"], ["other", "Other"]] as const;

// The event editor's tabs (D4.1). Every field says where the site shows it.
export const eventEssentialFields: readonly Spec[] = [
  { kind: "select", key: "kind", label: "Kind", options: eventKinds, hint: "Shown on: the field-log row and the event page." },
  { kind: "text", key: "title", label: "Title", hint: "Shown on: the field-log row and the event page." },
  { kind: "text", key: "organizer", label: "Organizer", hint: "Shown on: the event page.", optional: true },
  { kind: "text", key: "location", label: "Place", hint: "Shown on: the field-log row, after the title, and the event page.", optional: true },
  { kind: "date", key: "start", label: "Start date", hint: "Shown on: the field-log row (month) and the event page. The list is sorted by it." },
  { kind: "date", key: "end", label: "End date", hint: "Leave empty for a one-day event. Shown on: the event page.", optional: true },
  { kind: "text", key: "role", label: "Your role", hint: "e.g. Backend developer in a team of four. Shown on: the event page.", optional: true },
  { kind: "media", key: "media", label: "Cover image", hint: "Shown on: the hover preview in the field log and the top of the event page.", optional: true },
  { kind: "media", key: "demo", label: "Walkthrough video", hint: "Shown on: the event page, as \"Watch the walkthrough\" (plays when pressed).", optional: true, walkthrough: true },
];
export const eventStoryFields: readonly Spec[] = [
  { kind: "lines", key: "challenge", label: "The challenge", hint: "What the event asked for. One paragraph per line. Shown on: the event page.", optional: true },
  { kind: "textarea", key: "built", label: "What you built or presented", hint: "Shown on: the event page.", optional: true },
  { kind: "group", key: "outcome", label: "Outcome", hint: "Shown on: the field-log row and the event page.", optional: () => ({ text: "", evidence: "author_reported" }), fields: [
    { kind: "text", key: "text", label: "Result", hint: "e.g. 1st place, finalist, talk recording." },
    { kind: "select", key: "evidence", label: "Evidence", options: evidenceOptions },
  ] },
];
export const eventMomentFields: readonly Spec[] = [
  { kind: "list", key: "moments", label: "Moments", hint: "The event as a short timeline. Shown on: the event page and the field-log hover preview.", title: "title", empty: () => ({ when: "", title: "", text: "" }), fields: [
    { kind: "text", key: "when", label: "When", hint: "e.g. Fri 18:00, Week 2, Demo day." },
    { kind: "text", key: "title", label: "Title" },
    { kind: "textarea", key: "text", label: "What happened" },
    { kind: "media", key: "media", label: "Photo", optional: true },
  ] },
];
export const eventLinkFields: readonly Spec[] = [
  { kind: "list", key: "links", label: "Links", hint: "e.g. the demo, the repository, the talk recording. Shown on: the field-log row and the event page.", title: "label", empty: () => ({ label: "", href: "" }), fields: [{ kind: "text", key: "label", label: "Label" }, { kind: "url", key: "href", label: "Link" }] },
  { kind: "select", key: "project", label: "Related project", hint: "Shown on: the field-log row and the event page, linking to the project.", options: [], optional: true },
  { kind: "refs", key: "disciplines", label: "Disciplines", hint: "Shown on: About → “How I engineer”, the rows this event appears in.", source: "disciplines", optional: true },
];
export const eventFields: readonly Spec[] = [...eventEssentialFields, ...eventStoryFields, ...eventMomentFields, ...eventLinkFields];

/** Project list and case-study opening copy, edited with the same shared metadata schema as the API. */
export const projectFields: readonly Spec[] = [
  drawingSpec("visual", "Row drawing", "Shown on: the project row (home and the Projects page). None uses the default drawing from Site content → Home hero."),
  { kind: "media", key: "media", label: "Cover image or video", hint: "Shown on: the top of the case study. Images are resized in your browser; videos are compressed there before upload.", optional: true },
  { kind: "media", key: "demo", label: "Walkthrough video", hint: "Shown on: the case study, as \"Watch the walkthrough\" (plays when pressed). A demo of how the app works, up to 2 minutes.", optional: true, walkthrough: true },
  { kind: "list", key: "walkthroughChapters", label: "Walkthrough chapters", hint: "Where each part of the walkthrough starts, in seconds (1:40 is 100). Shown on: the case study, as jump buttons under the video.", title: "label", empty: () => ({ at: 0, label: "" }), fields: [
    { kind: "number", key: "at", label: "Starts at (seconds)" },
    { kind: "text", key: "label", label: "Chapter name", hint: "e.g. Plan a goal." },
  ] },
  { kind: "list", key: "screens", label: "Screens", hint: "Screenshots of the app, up to 12. Shown on: the case study's media stage, under Screens.", title: "caption", empty: () => ({}), fields: [
    { kind: "media", key: "media", label: "Screenshot" },
    { kind: "text", key: "caption", label: "Caption", hint: "One line under it.", optional: true },
  ] },
  { kind: "list", key: "photos", label: "Photos", hint: "Photos of the work (a demo day, the team, the hardware), up to 12. Shown on: the case study's media stage, under Photos.", title: "caption", empty: () => ({}), fields: [
    { kind: "media", key: "media", label: "Photo" },
    { kind: "text", key: "caption", label: "Caption", hint: "One line under it.", optional: true },
  ] },
  { kind: "textarea", key: "outcome", label: "Outcome", hint: "One sentence on what the project achieves. Shown on: the case-study cover, under the title.", optional: true },
  { kind: "list", key: "facts", label: "Fact sheet", hint: "Up to 8 short facts, e.g. Status / Live, Team / Solo, Tests / 540. Shown on: the case-study cover, beside the title.", title: "label", empty: () => ({ label: "", value: "" }), fields: [
    { kind: "text", key: "label", label: "Label" },
    { kind: "text", key: "value", label: "Value" },
  ] },
  { kind: "group", key: "result", label: "Headline result", hint: "One measured number from this project, e.g. 230+ / automated tests. Shown on: the case-study cover.", optional: () => ({ value: "", label: "" }), fields: [
    { kind: "text", key: "value", label: "Value", hint: "e.g. 230+, 35%." },
    { kind: "text", key: "label", label: "Label", hint: "What the number counts, e.g. automated tests gated by CI/CD." },
  ] },
];

const prose = (key: string, label: string, hint?: string): Spec => ({
  kind: "group", key, label, hint, optional: () => ({ paragraphs: [""] }), fields: [
    { kind: "text", key: "title", label: "Title", optional: true },
    { kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." },
  ],
});
const proseList = (key: string, label: string, hint?: string): Spec => ({
  kind: "list", key, label, hint, title: "title", empty: () => ({ title: "", paragraphs: [""] }), fields: [
    { kind: "text", key: "title", label: "Title", optional: true },
    { kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." },
  ],
});

export const LINK_KINDS = [["repository", "Source code"], ["demo", "Live demo"], ["documentation", "Documentation"], ["evidence", "Evidence"], ["other", "Other"]] as const;
const linkFields: readonly Spec[] = [
  { kind: "select", key: "kind", label: "Kind", options: LINK_KINDS },
  { kind: "text", key: "label", label: "Label", hint: "The link text, e.g. Source on GitHub." },
  { kind: "url", key: "href", label: "Address", hint: "An https:// link." },
];
const linkList = (key: string, label: string, hint?: string): Spec => ({ kind: "list", key, label, hint, title: "label", empty: () => ({ kind: "repository", label: "", href: "" }), fields: linkFields });

/** A documented result (summary, measured metrics, links) or a note that it is not documented yet. */
const resultSpec = (key: string, label: string, hint?: string): Spec => ({
  kind: "variant", key, label, hint, discriminant: "status", optional: true, variants: [
    { value: "documented", label: "Documented", empty: () => ({ summary: { paragraphs: [""] } }), fields: [
      { kind: "group", key: "summary", label: "Summary", fields: [{ kind: "text", key: "title", label: "Title", optional: true }, { kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." }] },
      { kind: "list", key: "metrics", label: "Metrics", title: "label", empty: () => ({ label: "", value: 0, unit: "", source: { kind: "evidence", label: "", href: "" } }), fields: [
        { kind: "text", key: "label", label: "Metric", hint: "e.g. p95 latency." },
        { kind: "number", key: "value", label: "Value" },
        { kind: "text", key: "unit", label: "Unit", hint: "e.g. ms, %, tests." },
        { kind: "group", key: "source", label: "Where it was measured", fields: linkFields },
      ] },
      linkList("links", "Links"),
    ] },
    { value: "not-documented", label: "Not documented yet", empty: () => ({}), fields: [{ kind: "textarea", key: "note", label: "Note", optional: true }] },
  ],
});

const graphNodes: readonly Spec[] = [
  { kind: "list", key: "nodes", label: "Boxes", title: "label", empty: () => ({ id: "", label: "" }), fields: [
    { kind: "text", key: "id", label: "Short id", hint: "Used by the arrows, e.g. api." },
    { kind: "text", key: "label", label: "Label" },
    { kind: "text", key: "responsibility", label: "Responsibility", hint: "Shown when a visitor selects the box.", optional: true },
    { kind: "number", key: "tier", label: "Row", hint: "1 is the top row. Leave every box empty to keep them on one row in order.", optional: true },
    { kind: "text", key: "group", label: "Group", hint: "Boxes with the same group are drawn inside one labelled box, e.g. Data plane.", optional: true },
  ] },
  { kind: "list", key: "connections", label: "Arrows", title: "label", empty: () => ({ from: "", to: "" }), fields: [
    { kind: "text", key: "from", label: "From (short id)" }, { kind: "text", key: "to", label: "To (short id)" }, { kind: "text", key: "label", label: "Label", optional: true },
  ] },
];
const visualCommon: readonly Spec[] = [
  { kind: "text", key: "id", label: "Short id", hint: "Unique in this case study, e.g. system-overview." },
  { kind: "text", key: "title", label: "Tab name", hint: "Short, e.g. System or One recall. Shown on: the diagram's tab in the Architecture part.", optional: true },
  { kind: "textarea", key: "description", label: "Description", hint: "What the diagram shows; also read out to screen readers." },
  { kind: "text", key: "caption", label: "Caption", optional: true },
];
const graphVariant = (value: string, label: string) => ({ value, label, empty: () => ({ id: "", description: "", nodes: [{ id: "", label: "" }], connections: [] }), fields: [...visualCommon, ...graphNodes] });
const visualsSpec: Spec = {
  kind: "list", key: "visuals", label: "Diagrams and visuals", hint: "Shown on: the case study's Architecture part, one tab per diagram, above the layer stack. Code, terminal output and screenshots show below it.", title: "id",
  empty: () => ({ kind: "architecture-diagram", id: "", description: "", nodes: [{ id: "", label: "" }], connections: [] }),
  fields: [{ kind: "variant", key: "", label: "", discriminant: "kind", variants: [
    graphVariant("architecture-diagram", "Architecture diagram"), graphVariant("request-flow", "Request flow"), graphVariant("data-flow", "Data flow"),
    graphVariant("component-map", "Component map"), graphVariant("deployment-topology", "Deployment topology"),
    { value: "sequence-flow", label: "Sequence of messages", empty: () => ({ id: "", description: "", participants: [{ id: "", label: "" }], steps: [] }), fields: [...visualCommon,
      { kind: "list", key: "participants", label: "Participants", title: "label", empty: () => ({ id: "", label: "" }), fields: [{ kind: "text", key: "id", label: "Short id" }, { kind: "text", key: "label", label: "Label" }] },
      { kind: "list", key: "steps", label: "Messages", title: "message", empty: () => ({ from: "", to: "", message: "" }), fields: [{ kind: "text", key: "from", label: "From" }, { kind: "text", key: "to", label: "To" }, { kind: "text", key: "message", label: "Message" }, { kind: "text", key: "note", label: "Note", hint: "Shown when a visitor selects the step.", optional: true }] }] },
    { value: "code-excerpt", label: "Code excerpt", empty: () => ({ id: "", description: "", language: "", code: "" }), fields: [...visualCommon, { kind: "text", key: "language", label: "Language" }, { kind: "textarea", key: "code", label: "Code" }] },
    { value: "terminal-excerpt", label: "Terminal output", empty: () => ({ id: "", description: "", commands: [""] }), fields: [...visualCommon, { kind: "lines", key: "commands", label: "Commands", hint: "One per line." }, { kind: "textarea", key: "output", label: "Output", optional: true }] },
    { value: "ui-evidence", label: "Screenshot", empty: () => ({ id: "", description: "", assetPath: "", alt: "" }), fields: [...visualCommon, { kind: "text", key: "assetPath", label: "Image path or URL" }, { kind: "text", key: "alt", label: "Alt text" }] },
  ] }],
};

/** The case study's parts, grouped like the tabs of the project editor (and the parts of the case-study page). */
export const storyFields: readonly Spec[] = [
  prose("problem", "Problem", "Shown on: the case study, “The problem”."), prose("context", "Context", "Shown on: the case study, beside the problem."),
  prose("role", "Your role", "Shown on: the case study, beside the problem."), proseList("constraints", "Constraints", "Shown on: the case study, under the problem."),
  prose("overview", "Overview", "Not shown on the current site."), proseList("challenges", "Challenges", "Not shown on the current site."),
];
export const architectureStoryFields: readonly Spec[] = [
  prose("architecture", "Architecture text", "Shown on: the case study, at the top of “Architecture”."),
  prose("implementation", "Implementation", "Shown on: the case study's Architecture part when there are no architecture tiers."),
  visualsSpec,
];
export const decisionFields: readonly Spec[] = [
  { kind: "list", key: "technicalDecisions", label: "Decisions", hint: "Shown on: the case study, “Decisions I made”.", title: "title", empty: () => ({ id: "", title: "", decision: { paragraphs: [""] } }), fields: [
    { kind: "text", key: "id", label: "Short id", hint: "Unique, lowercase, e.g. lineage-graph." },
    { kind: "text", key: "title", label: "Title" },
    { kind: "group", key: "decision", label: "Decision", fields: [{ kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." }] },
    { kind: "lines", key: "constraints", label: "Constraints", hint: "One per line.", optional: true },
    prose("rationale", "Why"),
    { kind: "list", key: "alternatives", label: "Alternatives", title: "approach", empty: () => ({ approach: "", tradeOff: "" }), fields: [{ kind: "text", key: "approach", label: "Approach" }, { kind: "text", key: "tradeOff", label: "Trade-off" }] },
    prose("implementation", "Implementation"),
    resultSpec("result", "Result"),
    prose("learning", "Learning"),
  ] },
];
export const learningFields: readonly Spec[] = [
  proseList("learnings", "Learnings", "Shown on: the case study, “What I learned”."),
  resultSpec("results", "Documented results", "Not shown on the current site (the results row comes from Site content → Results)."),
];
export const caseStudyLinkFields: readonly Spec[] = [linkList("links", "Case-study links", "Shown on: the case-study cover. Leave empty to use the project links below.")];

/** Every case-study field (all tabs). */
export const caseStudyFields: readonly Spec[] = [...storyFields, ...architectureStoryFields, ...decisionFields, ...learningFields, ...caseStudyLinkFields];

/** Architecture tiers and layer chapters (the case study's layer stack) and the project's principles. */
export const architectureFields: readonly Spec[] = [
  { kind: "list", key: "layers", label: "Layer chapters", hint: "Shown on: the case study's Architecture part, one chapter per layer beside the 3D layer stack.", title: "name", empty: () => ({ id: "", name: "", title: "", what: "" }), fields: [
    { kind: "text", key: "id", label: "Short id", hint: "Lowercase, e.g. frontend. Tier components open this chapter by its id." },
    { kind: "text", key: "name", label: "Name", hint: "e.g. Frontend, Backend, Data." },
    { kind: "text", key: "title", label: "Heading", hint: "e.g. Next.js dashboard." },
    { kind: "textarea", key: "what", label: "What it does" },
    { kind: "chips", key: "stack", label: "Stack", optional: true },
    { kind: "lines", key: "points", label: "Key points", hint: "One per line.", optional: true },
    { kind: "textarea", key: "code", label: "Code sample", optional: true },
  ] },
  { kind: "list", key: "tiers", label: "Architecture tiers", hint: "Shown on: the 3D layer stack in the case study, top tier first.", title: "name", empty: () => ({ name: "", components: [{ label: "" }] }), fields: [
    { kind: "text", key: "name", label: "Tier", hint: "Top first: Presentation, Application, Data, Delivery." },
    { kind: "list", key: "components", label: "Components", title: "label", empty: () => ({ label: "" }), fields: [
      { kind: "text", key: "label", label: "Component" },
      { kind: "text", key: "detail", label: "Detail", hint: "e.g. controller → service → repository.", optional: true },
      { kind: "text", key: "layer", label: "Opens layer", hint: "The short id of its layer chapter.", optional: true },
    ] },
    { kind: "text", key: "link", label: "Connection to the tier below", hint: "e.g. REST · HTTPS / JSON.", optional: true },
    { kind: "toggle", key: "infra", label: "Infrastructure tier (drawn dashed)" },
  ] },
];

/** Principles the project shows, each with evidence from this project. */
export const principleFields: readonly Spec[] = [
  { kind: "list", key: "principles", label: "Principles", hint: "Shown on: the case study, after the decisions. Each needs evidence from this project.", title: "statement", empty: () => ({ statement: "", where: "", evidence: "" }), fields: [
    { kind: "text", key: "statement", label: "Principle" },
    { kind: "text", key: "where", label: "Where applied", hint: "e.g. Backend, API." },
    { kind: "textarea", key: "evidence", label: "Evidence in this project" },
  ] },
];
