import { parsePresentation, type Presentation } from "../../schema/presentation.ts";

// The presentation the site renders (theme, routes, chrome, pages), validated before anything renders. A build writes
// the one it was given (config/ or the dashboard's published documents) to generated/presentation.json; development
// with fixture content renders config/ directly, so edits to those files hot-reload. Components cannot tell the source.
// config/ is only loaded in development, so a production bundle carries the presentation once.
const generated = import.meta.glob<Presentation>("../generated/presentation.json", { eager: true, import: "default" });
const config = import.meta.env.DEV ? import.meta.glob<Presentation>("../../../config/presentation.ts", { eager: true, import: "configPresentation" }) : {};
const fixtureMode = import.meta.env.DEV && (import.meta.env.VITE_PORTFOLIO_DATA_MODE ?? "fixture") === "fixture";
const fromGenerated = !fixtureMode && Object.values(generated)[0];
const source = fromGenerated || Object.values(config)[0];
if (!source) throw new Error("generated presentation.json is missing; run `pnpm content`");

export const { theme, bundle: siteBundle } = parsePresentation(source, undefined, fromGenerated ? "generated presentation.json" : "config/");
