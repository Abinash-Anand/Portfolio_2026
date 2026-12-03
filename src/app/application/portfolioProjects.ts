import { validatePortfolioDocument, validateGeneratedPortfolio } from "./portfolioContract";
import { createPortfolioRepository } from "./portfolioRepository";
import { PortfolioStore } from "./PortfolioStore";

// Content comes from the build's generated snapshot of this repository's portfolio.json (`pnpm content`), or, in
// development by default, from the fixture. No network source exists.
const snapshots = import.meta.glob("../generated/portfolio.json", { eager: true, import: "default" });
const fixtures = import.meta.env.DEV ? import.meta.glob("../../../fixtures/portfolio.fixture.json", { eager: true, import: "default" }) : {};
const mode = import.meta.env.VITE_PORTFOLIO_DATA_MODE ?? (import.meta.env.DEV ? "fixture" : "snapshot");
if (mode !== "snapshot" && mode !== "fixture") throw new Error("VITE_PORTFOLIO_DATA_MODE must be snapshot or fixture");
if (import.meta.env.PROD && mode !== "snapshot") throw new Error("Production rendering requires the generated snapshot");
const fixtureMode = import.meta.env.DEV && mode === "fixture";
const document = fixtureMode ? validatePortfolioDocument(Object.values(fixtures)[0], "development fixture") : validateGeneratedPortfolio(Object.values(snapshots)[0]).document;
if (fixtureMode && !document.fixture) throw new Error("Development fixture mode requires fixture=true");
if (import.meta.env.PROD && document.fixture) throw new Error("Production cannot render fixture portfolio content; run `pnpm content` first");
export const portfolioStore = new PortfolioStore(createPortfolioRepository(document));
export const portfolioProjects = portfolioStore.portfolio.projects;

export type PortfolioProjectView = (typeof portfolioProjects)[number];
