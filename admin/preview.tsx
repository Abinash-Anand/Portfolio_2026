// Draft preview: the real public site renderer, fed with drafts-over-published content and presentation (theme, site,
// pages) from the API.
import React from "react";
import ReactDOM from "react-dom/client";
import App from "../src/App";
import "../src/index.css";
import { parsePresentation } from "../src/schema/presentation.ts";
import { applyTheme } from "../src/engine/theme.ts";
import { registeredTypeNames } from "../src/registry/registeredTypes.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository";

const root = ReactDOM.createRoot(document.getElementById("root")!);
const notice = (text: string) => root.render(<p style={{ padding: 40, fontFamily: "Inter, Arial, sans-serif" }}>{text} <a href="/admin/">Back to the dashboard</a></p>);

fetch("/api/admin/preview", { credentials: "same-origin" })
  .then(async (response) => {
    if (response.status === 401) return notice("Sign in to the dashboard to preview drafts.");
    const preview = await response.json();
    if (!preview.document) return notice(`Nothing to preview yet (${preview.error ?? "no content"}).`);
    if (preview.error) console.warn(`Preview has a validation error that would block publishing: ${preview.error}`);
    let presentation;
    try { presentation = parsePresentation(preview.presentation, new Set(registeredTypeNames), "draft presentation"); }
    catch (error) { return notice(`The draft design or pages are invalid: ${error instanceof Error ? error.message : String(error)}`); }
    applyTheme(presentation.theme);
    // The preview lives at /admin/preview.html, outside every site route: show the home page there, not the 404 page.
    const { notFound: _notFound, ...site } = presentation.bundle.site;
    // "Preview this project" passes ?open=/projects/<slug>: start the site on that page (a same-site path only).
    const open = new URLSearchParams(location.search).get("open");
    if (open && /^\/(?!\/)[a-z0-9/_-]*$/i.test(open)) history.replaceState(null, "", open);
    root.render(<React.StrictMode><App bundle={{ ...presentation.bundle, site }} store={new PortfolioStore(createPortfolioRepository(preview.document))} /></React.StrictMode>);
  })
  .catch(() => notice("Could not reach the API."));
