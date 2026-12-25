// Defaults for labels added after content was first published (walkthrough video, 2026-12-07): the schema fills them
// when it parses, and the site's normaliser fills them for content read without parsing (dashboard-published content
// stored before the labels existed). One source for both. Owners can override them under Site content → Labels.
export const WALKTHROUGH_LABELS = { walkthrough: "Watch the walkthrough", captions: "Captions" } as const;
/** Case-study media stage (2026-12-25): the stage's name for screen readers, its tabs (Walkthrough, Screens, Photos) and the chapter list's name. */
export const CASE_STUDY_LABELS = { media: "Media", walkthroughTab: "Walkthrough", screens: "Screens", photos: "Photos", chapters: "Chapters" } as const;
