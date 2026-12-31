import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { AnalyticsPort } from "../app/application/AnalyticsPort.ts";
import type { RegistryEntry } from "../registry/types.ts";
import type { SiteBundle } from "../schema/site.ts";
import { useScrollSceneEngine } from "./sceneEngine.ts";
import { viewsLoaded, viewsRendered } from "../registry/lazy.tsx";
import { fillTemplate, type Scope } from "./bindings.ts";
import { EngineContext, ScopeContext, type Engine, type Modals } from "./context.ts";
import { Router, type State } from "./router.ts";
import { SchemaNodes } from "./SchemaRenderer.tsx";
import { scrollIntoViewUnheld } from "./motion.ts";

// The application shell: one router, one modal state, one scroll-scene engine. Renders the site chrome around the
// page the current route names. Knows nothing about where the bundle or the content came from.

function useScrollDepth(analytics: AnalyticsPort, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let pageRange = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    let lastDepth = 0;
    const onResize = () => { pageRange = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const onScroll = () => {
      const percent = Math.min(100, Math.floor(scrollY / pageRange * 100));
      for (const depth of [25, 50, 75, 100] as const) {
        if (percent >= depth && lastDepth < depth) { lastDepth = depth; analytics.track({ name: "scroll_depth", percent: depth }); }
      }
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
    };
  }, [analytics, enabled]);
}

/** Saves the scroll position in the current history entry, so Back/Forward can restore it. */
function useScrollMemory() {
  useEffect(() => {
    history.scrollRestoration = "manual";
    // Written once scrolling pauses, not every frame (2026-12-23): replaceState is synchronous work in the frame, and
    // Safari refuses it past about 100 calls in 10 s. A click (before the router navigates) or leaving the page saves
    // at once, so Back still returns to the exact position.
    let timer = 0;
    const write = () => { clearTimeout(timer); history.replaceState({ ...(history.state ?? {}), scroll: scrollY }, ""); };
    const save = () => { clearTimeout(timer); timer = window.setTimeout(write, 120); };
    addEventListener("scroll", save, { passive: true });
    addEventListener("click", write, { capture: true });
    addEventListener("pagehide", write);
    return () => { clearTimeout(timer); removeEventListener("scroll", save); removeEventListener("click", write, { capture: true }); removeEventListener("pagehide", write); };
  }, []);
}

/**
 * A first visit to a link with a hash (/#experience): the browser jumps before on-demand block views have rendered, so
 * once they have, the target is brought back into view, unless the visitor has scrolled in the meantime.
 */
function useInitialHash() {
  useEffect(() => {
    if (!location.hash) return;
    let cancelled = false;
    // Any input from the visitor means they have moved on; leave their position alone.
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const stop = () => { cancelled = true; inputs.forEach((name) => removeEventListener(name, stop, true)); };
    inputs.forEach((name) => addEventListener(name, stop, { capture: true, passive: true }));
    // React reveals resolved views in batches (about 300 ms apart), so wait until the target exists and the page height
    // has held for 20 frames (at most 3 s).
    const settle = (height: number, still: number, started: number) => requestAnimationFrame((now) => {
      if (cancelled) return;
      const current = document.documentElement.scrollHeight;
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      const held = target && current === height ? still + 1 : 0;
      if (held < 20 && now - started < 3000) return settle(current, held, started);
      if (target) scrollIntoViewUnheld(target, { behavior: "instant" });
      stop();
    });
    void viewsLoaded().then(() => settle(-1, 0, performance.now()));
    return stop;
  }, []);
}

/**
 * On a page change (not an overlay opening or closing over the same page): Back/Forward restore the saved position;
 * other navigations go to the top (or the hash target). Focus moves to the page heading and the title is announced.
 */
function useRouteChange(state: State, pagePath: string, title: string, announce: (text: string) => void) {
  const previous = useRef(pagePath);
  useEffect(() => {
    if (previous.current === pagePath) return;
    previous.current = pagePath;
    const saved = state.scroll;
    const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (state.cause === "pop" && typeof saved === "number") scrollTo({ top: saved, behavior: "instant" });
    else if (target) scrollIntoViewUnheld(target, { behavior: "instant" });
    else scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>("main [data-page-heading], main h1")?.focus({ preventScroll: true });
    announce(title);
  }, [pagePath, state, title, announce]);
}

export function SiteRenderer({ bundle, content, analytics, registry }: { bundle: SiteBundle; content: unknown; analytics: AnalyticsPort; registry: Readonly<Record<string, RegistryEntry>> }) {
  useScrollSceneEngine();
  useInitialHash();
  const router = useMemo(() => new Router(bundle.site.routes, import.meta.env.BASE_URL, () => ({ content, site: bundle.site }), bundle.site.notFound, viewsRendered), [bundle, content]);
  const state = useSyncExternalStore((listener) => router.subscribe(listener), () => router.current(), () => router.current());
  const { match } = state;
  const pageMatch = useMemo(() => router.page(state), [router, state]);
  const pagePath = state.background ?? state.path;
  const [announcement, setAnnouncement] = useState("");
  const [modalState, setModalState] = useState<Readonly<Record<string, unknown>>>({});
  const modals = useMemo<Modals>(() => ({
    open: (id, item) => setModalState((state) => ({ ...state, [id]: item })),
    close: (id) => setModalState((state) => {
      const next = { ...state };
      delete next[id];
      return next;
    }),
  }), []);
  const engine = useMemo<Engine>(() => ({ router, modals, analytics }), [router, modals, analytics]);
  const route = useMemo(() => ({ path: pagePath, page: pageMatch.route.page }), [pagePath, pageMatch.route.page]);
  const scope = useMemo<Scope>(() => ({ content, site: bundle.site, params: match.params, modal: modalState, route }), [content, bundle.site, match.params, modalState, route]);
  const title = fillTemplate(match.route.title, scope);
  useEffect(() => {
    document.title = title;
  }, [title]);
  useScrollDepth(analytics, bundle.site.analytics.scrollDepth);
  useScrollMemory();
  useRouteChange(state, pagePath, title, setAnnouncement);
  const page = bundle.pages[pageMatch.route.page];
  return (
    <EngineContext.Provider value={engine}>
      <ScopeContext.Provider value={scope}>
        <SchemaNodes nodes={bundle.site.chrome.before} registry={registry} />
        <main id="main" tabIndex={-1}>{page && <SchemaNodes nodes={page.children} registry={registry} />}</main>
        <SchemaNodes nodes={bundle.site.chrome.after} registry={registry} />
        <div className="visually-hidden" role="status" aria-live="polite">{announcement}</div>
      </ScopeContext.Provider>
    </EngineContext.Provider>
  );
}
