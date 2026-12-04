import { configPresentation } from "../../../config/presentation.ts";
import { parsePresentation } from "../../schema/presentation.ts";

// The presentation the site renders (theme, routes, chrome, pages), validated before anything renders. A build writes
// the one it was given (config/ or the dashboard's published documents) to generated/presentation.json; development
// with fixture content renders config/ directly, so edits to those files hot-reload. Components cannot tell the source.
const generated = import.meta.glob("../generated/presentation.json", { eager: true, import: "default" });
const fixtureMode = import.meta.env.DEV && (import.meta.env.VITE_PORTFOLIO_DATA_MODE ?? "fixture") === "fixture";
const source = !fixtureMode && Object.values(generated)[0] ? Object.values(generated)[0] : configPresentation;

export const { theme, bundle: siteBundle } = parsePresentation(source, undefined, fixtureMode || !Object.values(generated)[0] ? "config/" : "generated presentation.json");
