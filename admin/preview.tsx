// Draft preview: the real public site renderer, fed with drafts-over-published content from the API.
import React from "react";
import ReactDOM from "react-dom/client";
import App from "../src/App";
import { siteBundle } from "../src/app/application/siteBundle";
import "../src/index.css";
import { parseTheme } from "../src/schema/theme.ts";
import { applyTheme } from "../src/engine/theme.ts";
import themeConfig from "../config/theme.json";
import { PortfolioStore } from "../src/app/application/PortfolioStore";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository";

applyTheme(parseTheme(themeConfig));
const root = ReactDOM.createRoot(document.getElementById("root")!);
const notice = (text: string) => root.render(<p style={{ padding: 40, fontFamily: "Inter, Arial, sans-serif" }}>{text} <a href="/admin/">Back to the dashboard</a></p>);

fetch("/api/admin/preview", { credentials: "same-origin" })
  .then(async (response) => {
    if (response.status === 401) return notice("Sign in to the dashboard to preview drafts.");
    const preview = await response.json();
    if (!preview.document) return notice(`Nothing to preview yet (${preview.error ?? "no content"}).`);
    if (preview.error) console.warn(`Preview has a validation error that would block publishing: ${preview.error}`);
    // The preview lives at /admin/preview.html, outside every site route: show the home page there, not the 404 page.
    const { notFound: _notFound, ...site } = siteBundle.site;
    root.render(<React.StrictMode><App bundle={{ ...siteBundle, site }} store={new PortfolioStore(createPortfolioRepository(preview.document))} /></React.StrictMode>);
  })
  .catch(() => notice("Could not reach the API."));
