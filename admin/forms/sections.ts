import type { SectionForm, Spec } from "./spec.ts";

// One form per site section, grouped like the website. Labels use the owner's words, not keys; no JSON boxes.

const SECTIONS = [["top", "Top of page"], ["work", "Work"], ["experience", "Experience"], ["stack", "Stack"], ["about", "About"], ["services", "Services"], ["contact", "Contact"]] as const;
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
/** Impressum or privacy page (website audit 2026-12-31): the page and its footer link exist only while filled in. */
const legalPage = (key: string, label: string): Spec => ({ kind: "group", key, label, hint: "Leave empty to have no such page. Its heading is also the footer link.", optional: () => ({ eyebrow: "", title: "", description: "", sections: [{ body: "" }] }), fields: [
  { kind: "text", key: "eyebrow", label: "Eyebrow" }, { kind: "text", key: "title", label: "Heading" }, { kind: "text", key: "description", label: "Share description" },
  { kind: "list", key: "sections", label: "Sections", title: "heading", empty: () => ({ body: "" }), fields: [
    { kind: "text", key: "heading", label: "Heading", optional: true }, { kind: "textarea", key: "body", label: "Text", hint: "A blank line starts a new paragraph; a single line break stays a line break (for an address)." },
  ] },
] });
const story: Spec = { kind: "group", key: "story", label: "Longer story", optional: () => ({ paragraphs: [""] }), fields: [{ kind: "lines", key: "paragraphs", label: "Paragraphs", hint: "One paragraph per line." }] };
/** A capability on home's "How I engineer" fold (designTaskList.md DS2). */
const evidence: Spec = { kind: "group", key: "evidence", label: "How I engineer (home)", optional: () => ({ how: "", proofs: [], tools: [] }), fields: [
  { kind: "textarea", key: "how", label: "How I do it", hint: "One or two sentences, shown on the card." },
  { kind: "list", key: "proofs", label: "Proven in", title: "ref", empty: () => ({ ref: "", line: "" }), fields: [
    { kind: "text", key: "ref", label: "Where", hint: "A project slug (synthgraph), an experience id (letstream), or site for this portfolio. Up to four." },
    { kind: "text", key: "line", label: "What was proven there" },
    { kind: "text", key: "image", label: "Picture path", optional: true, hint: "Optional, e.g. /images/hero-atrium-900.webp. Projects without one use their media or drawing." },
  ] },
  { kind: "chips", key: "tools", label: "Tools", hint: "Comma-separated, named as in Technologies (up to eight); where each was used comes from there." },
] };

/** A small technical drawing (the project row's art; the earlier hero). */
export const drawingSpec = (key: string, label: string, hint?: string, optional = true): Spec => ({
  kind: "variant", key, label, hint, discriminant: "kind", optional, variants: [
    { value: "nodes", label: "Connected nodes", empty: () => ({ label: "" }), fields: [{ kind: "text", key: "label", label: "Caption", hint: "e.g. ENGINEERING / 04" }] },
    { value: "radar", label: "Radar", empty: () => ({ label: "" }), fields: [{ kind: "text", key: "label", label: "Caption" }] },
    { value: "pipeline", label: "Pipeline (3 steps)", empty: () => ({ labels: ["", "", ""] }), fields: [{ kind: "lines", key: "labels", label: "Step labels", count: 3, hint: "Three lines." }] },
    { value: "retrieval", label: "Retrieval (4 steps)", empty: () => ({ labels: ["", "", "", ""] }), fields: [{ kind: "lines", key: "labels", label: "Step labels", count: 4, hint: "Four lines." }] },
  ],
});

const CHAPTER_NAMES = {
  overview: "Overview", context: "Context", role: "Role", category: "Category", decisions: "Decisions", rationale: "Why", alternatives: "Alternatives",
  chosen: "Chosen approach", implementationDetail: "Implementation notes", technicalSurface: "Technical surface", learnings: "Learnings", metrics: "Metrics",
  links: "Links", undocumentedResult: "No documented result",
} as const;
const CHAPTER_LABELS = { ...CHAPTER_NAMES, questions: ["", "", "", ""] };

/** Site content areas, in the order a visitor meets them; what the site does not show comes last. */
export const siteAreas = ["Home hero", "Projects and case studies", "Experience", "Stack", "Engineering principles", "Education", "Services", "Contact", "Footer", "Across the site", "Not shown on the current site"] as const;

export const sectionForms: readonly SectionForm[] = [
  {
    key: "results", area: "Projects and case studies", shownOn: "Shown on: a case study's cover, up to three results that point at that project.", title: "Results", intro: "Measured results and the project or role they came from.", root: {
      kind: "list", key: "", label: "Results", title: "label", empty: () => ({ value: "", label: "", source: { kind: "project", id: "" } }), fields: [
        { kind: "text", key: "value", label: "Value" }, { kind: "text", key: "label", label: "Result" }, { kind: "resultSource", key: "source", label: "Source" },
      ],
    },
  },
  {
    key: "person", area: "Home hero", shownOn: "Shown on: the home hero (name, role, statement), page titles and link previews.", title: "About you", root: {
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
    key: "contact", area: "Contact", shownOn: "Shown on: home → Contact and the Contact page.", title: "Contact and booking", root: {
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
        { kind: "list", key: "facts", label: "What you are looking for", title: "label", hint: "Up to six short facts, e.g. Looking for → Working-student role; Hours → 20 per week; From → March 2027; Languages → English C1 · German B1. Shown on: the first screen of the home page and in Contact.", empty: () => ({ label: "", value: "" }), fields: [
          { kind: "text", key: "label", label: "Label" }, { kind: "text", key: "value", label: "Value" },
        ] },
      ],
    },
  },
  { key: "resume", area: "Footer", shownOn: "Shown on: the CV button on the home page's first screen, in Contact and in the footer.", title: "CV link", root: { kind: "resume", key: "", label: "CV" } },
  { key: "footer", area: "Footer", shownOn: "Shown on: the footer of every page.", title: "Footer", root: { kind: "group", key: "", label: "", fields: [{ kind: "text", key: "statement", label: "Footer line" }, { kind: "text", key: "backToTop", label: "Back-to-top link" }] } },
  {
    key: "experience", area: "Experience", shownOn: "Shown on: home → Experience and the Experience page.", title: "Experience", intro: "Shown newest first automatically.", root: {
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
    key: "education", area: "Education", shownOn: "Shown on: home and About → Education.", title: "Education", root: {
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
    key: "technologies", area: "Stack", shownOn: "Shown on: home → Stack and About → Stack.", title: "Engineering stack", root: {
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
    key: "disciplines", area: "Engineering principles", shownOn: "Shown on: About → “How I engineer”, one row per discipline.", title: "Disciplines", intro: "The rows of “How I engineer”. Changing an id breaks the projects and highlights that use it.", root: {
      kind: "list", key: "", label: "Disciplines", title: "label", empty: () => ({ id: "", label: "", summary: "" }), fields: [
        { kind: "text", key: "id", label: "Id", hint: "Lowercase words joined by hyphens, e.g. system-design." },
        { kind: "text", key: "label", label: "Name" },
        { kind: "text", key: "summary", label: "One-line summary" },
      ],
    },
  },
  {
    key: "engineeringPrinciples", area: "Engineering principles", shownOn: "Shown on: home and About, the four principles.", title: "Principles", root: {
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
    key: "services", area: "Services", shownOn: "Shown on: home → How I engineer and the Contact page.", title: "Services", root: {
      kind: "list", key: "", label: "Services", title: "title", empty: () => ({ id: "", title: "", description: "" }), fields: [
        { kind: "text", key: "id", label: "Short id" }, { kind: "text", key: "title", label: "Title" }, { kind: "textarea", key: "description", label: "Description" }, story, evidence,
      ],
    },
  },
  {
    key: "about", area: "Not shown on the current site", shownOn: "Not shown on the current site (the About page uses the sections above).", title: "About section", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "textarea", key: "description", label: "Description" }, { kind: "text", key: "location", label: "Location" },
        { kind: "textarea", key: "exploration", label: "What you are exploring" }, { kind: "text", key: "interestsLabel", label: "Interests heading" },
        { kind: "chips", key: "interests", label: "Interests", hint: "Comma-separated." },
      ],
    },
  },
  {
    key: "sections", area: "Across the site", shownOn: "Shown on: the heading above each home and About section.", title: "Section headings", root: {
      kind: "group", key: "", label: "", fields: [
        heading("projects", "Work"), heading("experience", "Experience"), heading("events", "Field log"), heading("stack", "Stack"),
        heading("engineering", "How I engineer"), heading("about", "About"), heading("services", "Services"),
      ],
    },
  },
  {
    key: "pages", area: "Across the site", shownOn: "Shown on: the top of the Projects, Experience, About, Contact and Events pages, the page-not-found page, and the Impressum and privacy pages.", title: "Pages", root: {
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
        legalPage("impressum", "Impressum page (/impressum)"), legalPage("privacy", "Privacy page (/privacy)"),
      ],
    },
  },
  {
    key: "navigation", area: "Across the site", shownOn: "Shown on: the top navigation of every page.", title: "Navigation", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "text", key: "label", label: "Name for screen readers" },
        { kind: "select", key: "initialSection", label: "Underlined at first", options: SECTIONS },
        { kind: "list", key: "links", label: "Links", title: "label", empty: () => ({ section: "work", label: "" }), fields: [{ kind: "select", key: "section", label: "Section", options: SECTIONS }, { kind: "text", key: "label", label: "Text" }] },
        { kind: "group", key: "contact", label: "Contact link", fields: [{ kind: "select", key: "section", label: "Section", options: SECTIONS }, { kind: "text", key: "label", label: "Text" }, { kind: "text", key: "cursor", label: "Cursor label" }] },
      ],
    },
  },
  {
    key: "hero", area: "Home hero", shownOn: "Shown on: the home hero's scroll cue, and the default drawing of project rows.", title: "Hero", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "group", key: "scrollCue", label: "Scroll cue", fields: [{ kind: "text", key: "label", label: "Text" }, { kind: "select", key: "section", label: "Scrolls to", options: SECTIONS }] },
        drawingSpec("visual", "Default project drawing", "Shown on: the project row of every project that has no drawing of its own.", false),
      ],
    },
  },
  { key: "labels", area: "Across the site", shownOn: "Shown on: buttons, cursor labels, evidence levels and months across the site.", title: "Interface labels", intro: "Small words used across the site: buttons, cursor labels, evidence levels, months.", root: { kind: "auto", key: "", label: "" } },
  {
    key: "projectDetail", area: "Projects and case studies", shownOn: "Shown on: the case study (the label above “The problem” and the architecture diagram labels).", title: "Case-study labels", root: {
      kind: "group", key: "", label: "", fields: [
        { kind: "lines", key: "decisionLabels", label: "Decision labels", count: 4, hint: "The first line is shown above “The problem” in every case study; the others are not shown on the current site." },
        { kind: "group", key: "architecture", label: "Architecture diagram", fields: [
          { kind: "text", key: "activeLabel", label: "Active part label", hint: "Shown before the description of the diagram part a visitor points at." },
          { kind: "text", key: "descriptionSuffix", label: "Description ending", hint: "Added after a part's name when it has no description of its own." },
        ] },
        { kind: "group", key: "", label: "Not shown on the current site", collapsed: true, fields: [
          { kind: "lines", key: "storySteps", label: "Story steps", count: 4 },
          { kind: "lines", key: "sectionLabels", label: "Section labels", count: 4 },
          { kind: "group", key: "implementation", label: "Implementation panel", fields: [
            { kind: "text", key: "summary", label: "Summary" }, { kind: "lines", key: "lines", label: "Lines", hint: "One per line." },
          ] },
          { kind: "group", key: "caseStudyLabels", label: "Chapter labels", optional: () => ({ ...CHAPTER_LABELS }), fields: [
            ...Object.entries(CHAPTER_NAMES).map(([key, label]): Spec => ({ kind: "text", key, label })),
            { kind: "lines", key: "questions", label: "Chapter questions", count: 4 },
          ] },
        ] },
      ],
    },
  },
];

export const evidenceOptions = EVIDENCE;
