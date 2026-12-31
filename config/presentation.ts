// The repository's presentation documents: design tokens, site (routes, chrome) and every page. The site renders these
// in development; the API serves them as defaults until the owner edits a document in the dashboard. A test keeps the
// page list in step with config/pages/.
import theme from "./theme.json" with { type: "json" };
import site from "./site.json" with { type: "json" };
import home from "./pages/home.json" with { type: "json" };
import projects from "./pages/projects.json" with { type: "json" };
import experience from "./pages/experience.json" with { type: "json" };
import about from "./pages/about.json" with { type: "json" };
import contact from "./pages/contact.json" with { type: "json" };
import events from "./pages/events.json" with { type: "json" };
import notFound from "./pages/not-found.json" with { type: "json" };
import impressum from "./pages/impressum.json" with { type: "json" };
import privacy from "./pages/privacy.json" with { type: "json" };

export const configPresentation: { theme: unknown; site: unknown; pages: Record<string, unknown> } = {
  theme, site, pages: { home, projects, experience, about, contact, events, "not-found": notFound, impressum, privacy },
};
