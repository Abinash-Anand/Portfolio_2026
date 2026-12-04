import site from "../../../config/site.json";
import theme from "../../../config/theme.json";
import { validateSiteBundleDocuments } from "./siteBundleContract.ts";

// Development edits config/ directly. Snapshot builds use the validated bundle shipped by the selected source.
const pages = import.meta.glob("../../../config/pages/*.json", { eager: true, import: "default" });
const snapshots = import.meta.glob("../generated/portfolio.json", { eager: true, import: "default" });
const useSnapshot = import.meta.env.PROD || import.meta.env.VITE_PORTFOLIO_DATA_MODE === "snapshot";
const generated = Object.values(snapshots)[0] as { bundle?: unknown } | undefined;
const source = useSnapshot
  ? generated?.bundle ?? (() => { throw new Error("Generated site bundle is missing; run `pnpm content` before building"); })()
  : {
      theme,
      site,
      pages: Object.fromEntries(Object.entries(pages).map(([path, page]) => [/([^/]+)\.json$/.exec(path)![1]!, page])),
    };

const validated = validateSiteBundleDocuments(source, "generated site bundle");
export const siteTheme = validated.theme;
export const siteBundle = { site: validated.site, pages: validated.pages };
