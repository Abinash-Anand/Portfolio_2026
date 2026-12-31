// The node types the component registry renders, as plain data, so code that cannot load React components (the API
// validating a page document, the build) can still reject unknown types. A test keeps it equal to the registry's keys.
export const registeredTypeNames: readonly string[] = [
  "section", "pinned_scene", "detail_overlay", "page_header", "page_links", "text_link", "not_found", "prose",
  "scroll_progress", "cursor", "navbar", "footer", "skip_link",
  "hero", "section_header", "project_list", "project_scenes", "case_study", "event_detail", "experience_timeline", "experience_story", "stack_wall", "principles",
  "education", "services_list", "service_detail", "contact", "engineering_matrix", "events_list", "numbers_first",
  "case_zoom", "stack_flythrough", "about_wipe", "capability_fold",
];
