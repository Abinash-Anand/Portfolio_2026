import { portfolioStore } from "./app/application/portfolioProjects";
import { siteBundle } from "./app/application/siteBundle";
import type { PortfolioStore } from "./app/application/PortfolioStore";
import { noAnalytics, type AnalyticsPort } from "./app/application/AnalyticsPort";
import type { SiteBundle } from "./schema/site.ts";
import { componentRegistry } from "./registry/componentRegistry.ts";
import { SiteRenderer } from "./engine/SiteRenderer.tsx";

// The website: the site bundle (config/site.json + config/pages/*.json) rendered through the component registry with
// the portfolio content. Layout, routes and chrome are data; see SCHEMA_DRIVEN_ARCHITECTURE.md.
export default function App({ store = portfolioStore, analytics = noAnalytics, bundle = siteBundle }: { store?: PortfolioStore; analytics?: AnalyticsPort; bundle?: SiteBundle } = {}) {
  return <SiteRenderer bundle={bundle} content={store.portfolio} analytics={analytics} registry={componentRegistry} />;
}
