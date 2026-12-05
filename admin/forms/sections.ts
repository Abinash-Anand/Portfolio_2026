import type { SectionForm, Spec } from "./spec";

// One form per site section. Labels use the owner's words, not keys. Rare structured values stay JSON.

const SECTIONS = [["top", "Top of page"], ["work", "Projects"], ["experience", "Experience"], ["stack", "Stack"], ["about", "About"], ["services", "Services"], ["contact", "Contact"]] as const;
const EVIDENCE = [["verified", "Verified"], ["author_reported", "Self-reported"], ["prototype", "Prototype"]] as const;

const heading = (key: string, label: string): Spec => ({
  kind: "group", key, label, fields: [
    { kind: "text", key: "index", label: "Number", hint: "Shown before the eyebrow, e.g. 01. Leave empty for none.", optional: true },
    { kind: "text", key: "eyebrow", label: "Eyebrow" },
    { kind: "text", key: "title", label: "Heading" },
    { kind: "textarea", key: "note", label: "Note", optional: true },
  ],
});
const pageCopy = (key: string, label: string): Spec => ({
  kind: "group", key, label, fields: [
    { kind: "text", key: "eyebrow", label: "Eyebrow" },
    { kind: "text", key: "title", label: "Page heading" },
    { kind: "textarea", key: "intro", label: "Intro", optional: true },
    { kind: "text", key: "description", label: "Share description", hint: "Shown in link previews (LinkedIn, Slack…)." },
  ],
});
const story: Spec = { kind: "group", key: "story", label: "Longer story", optional: () => ({ paragraphs: [""] }), fields: [{ kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." }] };

export const sectionForms: readonly SectionForm[] = [
  {
    key: "results", area: "Evidence", title: "Results", intro: "Measured results and the project or role they came from. The home page shows the first six in this order, leaving out a project's number that its hero row already shows; put the strongest first.", root: {
      kind: "list", key: "", label: "Results", title: "label", empty: () => ({ value: "", label: "", source: { kind: "project", id: "" } }), fields: [
        { kind: "text", key: "value", label: "Value" }, { kind: "text", key: "label", label: "Result" }, { kind: "resultSource", key: "source", label: "Source" },
      ],
    },
  },
  {
    key: "person", area: "Profile", title: "About you", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "text", key: "name", label: "Name" },
        { kind: "text", key: "role", label: "Role", hint: "Shown under your name and in page titles." },
        { kind: "text", key: "location", label: "Location" },
        { kind: "textarea", key: "statement", label: "Statement", hint: "The large hero line." },
        { kind: "textarea", key: "summary", label: "Summary", hint: "Also used for link previews of the home page." },
        { kind: "text", key: "portrait", label: "Portrait", hint: "A path in public/ (e.g. /portrait.webp) or an https URL." },
      ],
    },
  },
  {
    key: "contact", area: "Profile", title: "Contact and booking", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "email", key: "email", label: "Email" },
        { kind: "text", key: "availability", label: "Availability" },
        { kind: "text", key: "location", label: "Location" },
        { kind: "lines", key: "headingLines", label: "Big heading", hint: "One line per row of the heading." },
        { kind: "text", key: "cursor", label: "Cursor label", hint: "Word shown in the cursor over the email." },
        { kind: "url", key: "calendly", label: "Booking link", hint: "An https link to your calendar. Leave empty to hide booking.", optional: true },
        { kind: "group", key: "booking", label: "Booking button", optional: () => ({ label: "", detail: "", accessibleLabel: "" }), fields: [
          { kind: "text", key: "label", label: "Button text" }, { kind: "text", key: "detail", label: "Detail line" }, { kind: "text", key: "accessibleLabel", label: "Screen-reader label" },
        ] },
        { kind: "list", key: "socials", label: "Social links", title: "label", empty: () => ({ label: "", href: "" }), fields: [
          { kind: "text", key: "label", label: "Label" }, { kind: "url", key: "href", label: "Link" },
        ] },
      ],
    },
  },
  { key: "resume", area: "Profile", title: "CV link", root: { kind: "resume", key: "", label: "CV" } },
  { key: "footer", area: "Profile", title: "Footer", root: { kind: "group", key: "", label: "", fields: [{ kind: "text", key: "statement", label: "Footer line" }, { kind: "text", key: "backToTop", label: "Back-to-top link" }] } },
  {
    key: "experience", area: "Experience", title: "Experience", intro: "Shown newest first automatically.", root: {
      kind: "list", key: "", label: "Positions", title: "company", empty: () => ({ id: "", company: "", role: "", start: "", end: null, technologies: [], description: "" }), fields: [
        { kind: "text", key: "id", label: "Short id", hint: "Lowercase, unique, e.g. acme-2024." },
        { kind: "text", key: "company", label: "Company" },
        { kind: "text", key: "role", label: "Role" },
        { kind: "month", key: "start", label: "Start", hint: "YYYY-MM or YYYY." },
        { kind: "month", key: "end", label: "End", now: "I work here now" },
        { kind: "chips", key: "technologies", label: "Technologies", hint: "Comma-separated." },
        { kind: "refs", key: "disciplines", label: "Disciplines", source: "disciplines", optional: true },
        { kind: "textarea", key: "description", label: "Description" },
        { kind: "lines", key: "highlights", label: "Highlights", hint: "One per line.", optional: true },
        story,
      ],
    },
  },
  {
    key: "education", area: "Experience", title: "Education", root: {
      kind: "list", key: "", label: "Chapters", title: "institution", fixed: true, empty: () => ({}), fields: [
        { kind: "text", key: "id", label: "Short id" },
        { kind: "text", key: "chapterLabel", label: "Chapter label" },
        { kind: "text", key: "institution", label: "Institution" },
        { kind: "text", key: "degreeShort", label: "Degree" },
        { kind: "text", key: "field", label: "Field of study" },
        { kind: "month", key: "start", label: "Start", hint: "YYYY-MM or YYYY." },
        { kind: "month", key: "end", label: "End", hint: "YYYY-MM or YYYY." },
        { kind: "toggle", key: "endIsExpected", label: "The end date is expected (still studying)" },
        { kind: "group", key: "metaPrimary", label: "First detail row", fields: [{ kind: "text", key: "label", label: "Label" }, { kind: "text", key: "value", label: "Value" }] },
        { kind: "group", key: "metaSecondary", label: "Second detail row", fields: [{ kind: "text", key: "label", label: "Label" }, { kind: "text", key: "value", label: "Value" }] },
      ],
    },
  },
  {
    key: "technologies", area: "Skills", title: "Engineering stack", root: {
      kind: "list", key: "", label: "Groups", title: "label", empty: () => ({ label: "", items: [] }), fields: [
        { kind: "text", key: "label", label: "Group name" },
        { kind: "list", key: "items", label: "Technologies", title: "name", empty: () => ({ name: "", usedIn: [] }), fields: [
          { kind: "text", key: "name", label: "Name" },
          { kind: "select", key: "depth", label: "Depth", optional: true, options: [["daily", "Use daily"], ["shipped", "Shipped with"], ["familiar", "Familiar with"]], hint: "Unset tools appear under Shipped with." },
          { kind: "usedIn", key: "usedIn", label: "Used in" },
        ] },
      ],
    },
  },
  {
    key: "disciplines", area: "Skills", title: "Disciplines", intro: "The rows of “How I engineer”. Changing an id breaks the projects and highlights that use it.", root: {
      kind: "list", key: "", label: "Disciplines", title: "label", empty: () => ({ id: "", label: "", summary: "" }), fields: [
        { kind: "text", key: "id", label: "Id", hint: "Lowercase words joined by hyphens, e.g. system-design." },
        { kind: "text", key: "label", label: "Name" },
        { kind: "text", key: "summary", label: "One-line summary" },
      ],
    },
  },
  {
    key: "engineeringPrinciples", area: "Skills", title: "Principles", root: {
      kind: "list", key: "", label: "Principles", title: "label", fixed: true, empty: () => ({}), fields: [
        { kind: "text", key: "id", label: "Short id" },
        { kind: "text", key: "label", label: "Tab label" },
        { kind: "textarea", key: "statement", label: "Statement" },
        { kind: "textarea", key: "explanation", label: "Explanation" },
        { kind: "list", key: "evidence", label: "Evidence", title: "label", fixed: true, empty: () => ({}), fields: [{ kind: "text", key: "label", label: "Label" }, { kind: "text", key: "descriptor", label: "Descriptor" }] },
      ],
    },
  },
  {
    key: "services", area: "Skills", title: "Services", root: {
      kind: "list", key: "", label: "Services", title: "title", empty: () => ({ id: "", title: "", description: "" }), fields: [
        { kind: "text", key: "id", label: "Short id" }, { kind: "text", key: "title", label: "Title" }, { kind: "textarea", key: "description", label: "Description" }, story,
      ],
    },
  },
  {
    key: "about", area: "Profile", title: "About section", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "textarea", key: "description", label: "Description" }, { kind: "text", key: "location", label: "Location" },
        { kind: "textarea", key: "exploration", label: "What you are exploring" }, { kind: "text", key: "interestsLabel", label: "Interests heading" },
        { kind: "chips", key: "interests", label: "Interests", hint: "Comma-separated." },
      ],
    },
  },
  {
    key: "sections", area: "Wording", title: "Section headings", root: {
      kind: "group", key: "", label: "", fields: [
        heading("projects", "Projects"), heading("experience", "Experience"), heading("events", "Field log"), heading("stack", "Stack"),
        heading("engineering", "How I engineer"), heading("about", "About"), heading("services", "Services"),
      ],
    },
  },
  {
    key: "pages", area: "Wording", title: "Pages", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "group", key: "links", label: "Page links", fields: [
          { kind: "text", key: "label", label: "Name for screen readers" },
          { kind: "list", key: "items", label: "Links", title: "label", empty: () => ({ label: "", to: "/" }), fields: [{ kind: "text", key: "label", label: "Text" }, { kind: "text", key: "to", label: "Page", hint: "A site path such as /projects." }] },
        ] },
        pageCopy("projects", "Projects page"), pageCopy("experience", "Experience page"), pageCopy("about", "About page"), pageCopy("contact", "Contact page"), pageCopy("events", "Events page"),
        { kind: "group", key: "notFound", label: "Page not found", fields: [
          { kind: "text", key: "eyebrow", label: "Eyebrow" }, { kind: "text", key: "title", label: "Heading" }, { kind: "text", key: "message", label: "Message" },
          { kind: "text", key: "homeLabel", label: "Link home" }, { kind: "text", key: "description", label: "Share description" },
        ] },
      ],
    },
  },
  {
    key: "navigation", area: "Wording", title: "Navigation", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "text", key: "label", label: "Name for screen readers" },
        { kind: "select", key: "initialSection", label: "Underlined at first", options: SECTIONS },
        { kind: "list", key: "links", label: "Links", title: "label", empty: () => ({ section: "work", label: "" }), fields: [{ kind: "select", key: "section", label: "Section", options: SECTIONS }, { kind: "text", key: "label", label: "Text" }] },
        { kind: "group", key: "contact", label: "Contact link", fields: [{ kind: "select", key: "section", label: "Section", options: SECTIONS }, { kind: "text", key: "label", label: "Text" }, { kind: "text", key: "cursor", label: "Cursor label" }] },
      ],
    },
  },
  {
    key: "hero", area: "Wording", title: "Hero", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "group", key: "scrollCue", label: "Scroll cue", fields: [{ kind: "text", key: "label", label: "Text" }, { kind: "select", key: "section", label: "Scrolls to", options: SECTIONS }] },
        { kind: "json", key: "visual", label: "Hero diagram" },
      ],
    },
  },
  { key: "labels", area: "Wording", title: "Interface labels", intro: "Small words used across the site: buttons, cursor labels, evidence levels, months.", root: { kind: "auto", key: "", label: "" } },
  {
    key: "projectDetail", area: "Wording", title: "Case-study labels", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "lines", key: "storySteps", label: "Story steps", count: 4 }, { kind: "lines", key: "decisionLabels", label: "Decision labels", count: 4 },
        { kind: "lines", key: "sectionLabels", label: "Section labels", count: 4 },
        { kind: "auto", key: "architecture", label: "Architecture" },
        { kind: "json", key: "implementation", label: "Implementation panel" },
        { kind: "json", key: "caseStudyLabels", label: "Chapter labels", optional: true },
      ],
    },
  },
];

export const evidenceOptions = EVIDENCE;
