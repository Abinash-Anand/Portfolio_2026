import site from "../../../config/site.json";
import { parseSiteBundle } from "../../schema/site.ts";

// The site bundle from the repository's config/ files, validated before anything renders. (The dashboard will serve
// the same shape; components cannot tell the difference.)
const pages = import.meta.glob("../../../config/pages/*.json", { eager: true, import: "default" });

export const siteBundle = parseSiteBundle({
  site,
  pages: Object.fromEntries(Object.entries(pages).map(([path, page]) => [/([^/]+)\.json$/.exec(path)![1]!, page])),
});
