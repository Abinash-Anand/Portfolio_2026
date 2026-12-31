// Defaults for labels added after content was first published (walkthrough video, 2026-12-07): the schema fills them
// when it parses, and the site's normaliser fills them for content read without parsing (dashboard-published content
// stored before the labels existed). One source for both. Owners can override them under Site content → Labels.
/** Site-wide labels added by the website audit (2026-12-31): the skip link. */
export const SITE_LABELS = { skipToContent: "Skip to content" } as const;
export const WALKTHROUGH_LABELS = { walkthrough: "Watch the walkthrough", captions: "Captions" } as const;
/** Case-study media stage (2026-12-25): the stage's name for screen readers, its tabs (Walkthrough, Screens, Photos) and the
 *  chapter list's name; architecture diagrams: the Diagram / As text switch, the selected box's links and the hint. */
export const CASE_STUDY_LABELS = { media: "Media", walkthroughTab: "Walkthrough", screens: "Screens", photos: "Photos", chapters: "Chapters",
  diagram: "Diagram", asText: "As text", talksTo: "Talks to", calledBy: "Called by", diagramHint: "Select a box or a step to see its details." } as const;
