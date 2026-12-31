import type { RegistryEntry } from "./types.ts";
import { section } from "../primitives/Section.tsx";
import { pinnedScene } from "../primitives/PinnedScene.tsx";
import { detailOverlay } from "../primitives/DetailOverlay.tsx";
import { pageHeader } from "../primitives/PageHeader.tsx";
import { pageLinks } from "../primitives/PageLinks.tsx";
import { textLink } from "../primitives/TextLink.tsx";
import { notFound } from "../primitives/NotFound.tsx";
import { scrollProgress } from "../chrome/ScrollProgress.tsx";
import { cursor } from "../chrome/Cursor.tsx";
import { navbar } from "../chrome/Navbar.tsx";
import { footer } from "../chrome/Footer.tsx";
import { skipLink } from "../chrome/SkipLink.tsx";
import { prose } from "../primitives/Prose.tsx";
import { hero } from "../blocks/Hero.tsx";
import { sectionHeader } from "../blocks/SectionHeader.tsx";
import { projectList } from "../blocks/ProjectList.tsx";
import { projectScenes } from "../blocks/ProjectScenes.tsx";
import { caseStudy } from "../blocks/CaseStudy.tsx";
import { eventDetail } from "../blocks/EventDetail.tsx";
import { experienceTimeline } from "../blocks/ExperienceTimeline.tsx";
import { capabilityFold } from "../blocks/CapabilityFold.tsx";
import { experienceStory } from "../blocks/ExperienceStory.tsx";
import { stackWall } from "../blocks/StackWall.tsx";
import { aboutWipe, caseZoom, stackFlythrough } from "../blocks/CinematicScenes.tsx";
import { principles } from "../blocks/Principles.tsx";
import { education } from "../blocks/Education.tsx";
import { servicesList } from "../blocks/ServicesList.tsx";
import { serviceDetail } from "../blocks/ServiceDetail.tsx";
import { contact } from "../blocks/Contact.tsx";
import { engineeringMatrixBlock } from "../blocks/EngineeringMatrix.tsx";
import { eventsList } from "../blocks/EventsList.tsx";
import { numbersFirst } from "../blocks/NumbersFirst.tsx";

/**
 * Every component a schema node may name. Adding UI = one entry here (component + Zod props schema) and a test;
 * pages then use it from JSON. Keys are the `type` values in config/site.json and config/pages/*.json.
 */
export const componentRegistry: Readonly<Record<string, RegistryEntry>> = {
  // primitives
  section,
  pinned_scene: pinnedScene,
  detail_overlay: detailOverlay,
  page_header: pageHeader,
  page_links: pageLinks,
  text_link: textLink,
  not_found: notFound,
  prose,
  // chrome
  scroll_progress: scrollProgress,
  skip_link: skipLink,
  cursor,
  navbar,
  footer,
  // blocks
  hero,
  section_header: sectionHeader,
  project_list: projectList,
  project_scenes: projectScenes,
  case_study: caseStudy,
  event_detail: eventDetail,
  experience_timeline: experienceTimeline,
  capability_fold: capabilityFold,
  experience_story: experienceStory,
  stack_wall: stackWall,
  principles,
  education,
  services_list: servicesList,
  service_detail: serviceDetail,
  contact,
  engineering_matrix: engineeringMatrixBlock,
  events_list: eventsList,
  numbers_first: numbersFirst,
  // cinematic scenes (2026-12-23)
  case_zoom: caseZoom,
  stack_flythrough: stackFlythrough,
  about_wipe: aboutWipe,
};

export const registeredTypes: ReadonlySet<string> = new Set(Object.keys(componentRegistry));
