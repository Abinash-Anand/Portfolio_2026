export type FormField =
  | { kind: "text" | "textarea" | "email" | "url" | "month" | "date"; path: string; label: string; hint?: string }
  | { kind: "nullableMonth"; path: string; label: string; nowLabel: string; hint?: string }
  | { kind: "toggle"; path: string; label: string; hint?: string }
  | { kind: "select"; path: string; label: string; options: readonly { value: string; label: string }[] }
  | { kind: "chips"; path: string; label: string; hint?: string }
  | { kind: "uses"; path: string; label: string; hint?: string }
  | { kind: "group"; path: string; label: string; fields: readonly FormField[] }
  | { kind: "list"; path: string; label: string; itemLabel: string; fields: readonly FormField[]; defaultItem: unknown; min?: number; max?: number };

const text = (path: string, label: string, hint?: string): FormField => ({ kind: "text", path, label, hint });
const area = (path: string, label: string, hint?: string): FormField => ({ kind: "textarea", path, label, hint });
const chips = (path: string, label: string, hint?: string): FormField => ({ kind: "chips", path, label, hint });
const group = (path: string, label: string, fields: readonly FormField[]): FormField => ({ kind: "group", path, label, fields });
const list = (path: string, label: string, itemLabel: string, fields: readonly FormField[], defaultItem: unknown, min?: number, max?: number): FormField => ({ kind: "list", path, label, itemLabel, fields, defaultItem, min, max });
const headingFields = [text("index", "Index"), text("eyebrow", "Eyebrow"), text("title", "Title"), text("note", "Note (optional)")];
const pageFields = [text("eyebrow", "Eyebrow"), text("title", "Title"), text("intro", "Introduction (optional)"), area("description", "Description")];

const metaRow = (path: string, label: string): FormField => group(path, label, [text("label", "Label"), text("value", "Value")]);
const educationItem = {
  id: "", chapterLabel: "", start: "", end: "", endIsExpected: false, institution: "", degreeShort: "", field: "",
  metaPrimary: { label: "", value: "" }, metaSecondary: { label: "", value: "" },
};
const experienceItem = { id: "", company: "", role: "", start: "", end: null, technologies: [], disciplines: [], description: "", story: { paragraphs: [] }, highlights: [] };
const principleItem = { id: "", label: "", statement: "", explanation: "", evidence: Array.from({ length: 4 }, () => ({ label: "", descriptor: "" })) };

export const SITE_SECTION_LABELS: Record<string, string> = {
  person: "Profile", navigation: "Navigation", hero: "Hero details", sections: "Section headings", projectDetail: "Case-study wording",
  experience: "Experience", technologies: "Skills", disciplines: "Disciplines", education: "Education", about: "About",
  engineeringPrinciples: "Principles", services: "Services", contact: "Contact", resume: "Résumé", footer: "Footer",
  pages: "Page copy", labels: "Wording",
};

export const SECTION_FORM_SPECS: Record<string, readonly FormField[]> = {
  person: [
    text("name", "Name"), text("role", "Headline role"), text("location", "Location"),
    area("statement", "Statement", "Line breaks are preserved."), area("summary", "Summary"), text("portrait", "Portrait image path or URL"),
  ],
  experience: [list("", "Experience entries", "Entry", [
    text("id", "Entry ID"), text("company", "Company"), text("role", "Role"),
    { kind: "month", path: "start", label: "Start (YYYY or YYYY-MM)" },
    { kind: "nullableMonth", path: "end", label: "End (YYYY or YYYY-MM)", nowLabel: "I work here now" },
    chips("technologies", "Technologies", "One item per line."), chips("disciplines", "Disciplines", "Use discipline IDs, one per line."),
    area("description", "Description"), chips("highlights", "Highlights", "One item per line."),
    group("story", "Story", [chips("paragraphs", "Paragraphs", "One paragraph per line.")]),
  ], experienceItem, 1)],
  education: [list("", "Education chapters", "Chapter", [
    text("id", "Chapter ID"), text("chapterLabel", "Chapter label"), text("institution", "Institution"), text("degreeShort", "Degree"), text("field", "Field"),
    { kind: "month", path: "start", label: "Start (YYYY or YYYY-MM)" }, { kind: "month", path: "end", label: "End (YYYY or YYYY-MM)" },
    { kind: "toggle", path: "endIsExpected", label: "End date is expected" }, metaRow("metaPrimary", "Primary detail row"), metaRow("metaSecondary", "Secondary detail row"),
  ], educationItem, 2, 2)],
  technologies: [list("", "Skill groups", "Group", [
    text("label", "Group name"), list("items", "Skills", "Skill", [text("name", "Name"), { kind: "uses", path: "usedIn", label: "Used in", hint: "Choose project slugs or add a free-text place." }], { name: "", usedIn: [] }, 1),
  ], { label: "", items: [] }, 1)],
  engineeringPrinciples: [list("", "Engineering principles", "Principle", [
    text("id", "Principle ID"), text("label", "Lens"), area("statement", "Statement"), area("explanation", "Explanation"),
    list("evidence", "Evidence points", "Evidence", [text("label", "Label"), text("descriptor", "Description")], { label: "", descriptor: "" }, 4, 4),
  ], principleItem, 4, 4)],
  services: [list("", "Services", "Service", [
    text("id", "Service ID"), text("title", "Title"), area("description", "Description"), group("story", "Story", [chips("paragraphs", "Paragraphs", "One paragraph per line.")]),
  ], { id: "", title: "", description: "", story: { paragraphs: [] } }, 1)],
  contact: [
    { kind: "email", path: "email", label: "Email" }, { kind: "url", path: "calendly", label: "Booking link" },
    group("booking", "Booking link wording", [text("label", "Link label"), text("detail", "Detail"), text("accessibleLabel", "Accessible label")]),
    text("availability", "Availability"), text("location", "Location"), chips("headingLines", "Heading lines", "One line per item."), text("cursor", "Cursor label"),
    list("socials", "Social links", "Link", [text("label", "Label"), { kind: "url", path: "href", label: "HTTPS URL" }], { label: "", href: "" }),
  ],
  labels: [
    group("overlay", "Overlay controls", [text("close", "Close label"), text("closeAria", "Close accessible label")]),
    ...["projectOverlay", "experienceOverlay", "serviceOverlay", "projectCta", "projectCursor", "projectVisualPrefix", "experienceCursor", "serviceCursor", "caseProgressAria", "usedIn", "experienceTechnologies", "capability", "discussProject", "experienceTimelineAria", "experienceScrollHint", "experienceExpand", "principleSelectorAria", "educationLabel", "present", "allEvents", "legendEvidence", "legendTagged"].map((path) => {
      const label = path.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
      return text(path, label[0]!.toUpperCase() + label.slice(1));
    }),
    chips("months", "Month names", "Twelve short names, in calendar order."),
    group("evidence", "Evidence levels", [text("verified", "Verified"), text("author_reported", "Self-reported"), text("prototype", "Prototype")]),
    group("eventKinds", "Event kinds", [text("hackathon", "Hackathon"), text("talk", "Talk"), text("competition", "Competition"), text("workshop", "Workshop"), text("other", "Other")]),
  ],
  about: [text("description", "Description"), text("location", "Location"), text("exploration", "Exploring"), text("interestsLabel", "Interests heading"), chips("interests", "Interests", "One item per line.")],
  navigation: [text("label", "Navigation label"), { kind: "select", path: "initialSection", label: "Initial section", options: ["top", "work", "experience", "events", "stack", "engineering", "about", "services", "contact"].map((value) => ({ value, label: value })) }, list("links", "Navigation links", "Link", [{ kind: "select", path: "section", label: "Section", options: ["top", "work", "experience", "events", "stack", "engineering", "about", "services", "contact"].map((value) => ({ value, label: value })) }, text("label", "Link label")], { section: "top", label: "" }, 1), group("contact", "Contact link", [{ kind: "select", path: "section", label: "Section", options: ["top", "work", "experience", "events", "stack", "engineering", "about", "services", "contact"].map((value) => ({ value, label: value })) }, text("label", "Link label"), text("cursor", "Cursor label")])],
  sections: [
    ...["projects", "experience", "events", "stack", "engineering", "about", "services"].map((path) => group(path, path[0]!.toUpperCase() + path.slice(1), headingFields)),
  ],
  disciplines: [list("", "Disciplines", "Discipline", [text("id", "ID"), text("label", "Label"), area("summary", "Summary")], { id: "", label: "", summary: "" }, 1)],
  projectDetail: [chips("storySteps", "Story step labels", "Exactly four, in display order."), chips("decisionLabels", "Decision labels", "Exactly four, in display order."), chips("sectionLabels", "Section labels", "Exactly four, in display order."), group("implementation", "Implementation", [chips("lines", "Implementation lines"), text("summary", "Summary")]), group("architecture", "Architecture", [text("activeLabel", "Active label"), text("descriptionSuffix", "Description suffix")])],
  footer: [text("statement", "Footer statement"), text("backToTop", "Back to top label")],
  pages: [
    group("links", "Page links", [text("label", "Links heading"), list("items", "Links", "Link", [text("label", "Label"), text("to", "Site path")], { label: "", to: "/" }, 1)]),
    ...["projects", "experience", "events", "about", "contact"].map((path) => group(path, path[0]!.toUpperCase() + path.slice(1), pageFields)),
    group("notFound", "Not found page", [text("eyebrow", "Eyebrow"), text("title", "Title"), text("message", "Message"), text("homeLabel", "Home link label"), area("description", "Description")]),
  ],
};

export const ADVANCED_SECTION_KEYS = new Set(["hero", "resume"]);
