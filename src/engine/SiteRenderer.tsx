import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { AnalyticsPort } from "../app/application/AnalyticsPort.ts";
import type { RegistryEntry } from "../registry/types.ts";
import type { SiteBundle } from "../schema/site.ts";
import { useScrollSceneEngine } from "../useParallaxEngine.ts";
import { fillTemplate, type Scope } from "./bindings.ts";
import { EngineContext, ScopeContext, type Engine, type Modals } from "./context.ts";
import { Router } from "./router.ts";
import { SchemaNodes } from "./SchemaRenderer.tsx";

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

export function SiteRenderer({ bundle, content, analytics, registry }: { bundle: SiteBundle; content: unknown; analytics: AnalyticsPort; registry: Readonly<Record<string, RegistryEntry>> }) {
  useScrollSceneEngine();
  const router = useMemo(() => new Router(bundle.site.routes, import.meta.env.BASE_URL, () => ({ content, site: bundle.site })), [bundle, content]);
  const { match } = useSyncExternalStore((listener) => router.subscribe(listener), () => router.current(), () => router.current());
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
  const scope = useMemo<Scope>(() => ({ content, site: bundle.site, params: match.params, modal: modalState }), [content, bundle.site, match.params, modalState]);
  const title = fillTemplate(match.route.title, scope);
  useEffect(() => {
    document.title = title;
  }, [title]);
  useScrollDepth(analytics, bundle.site.analytics.scrollDepth);
  const page = bundle.pages[match.route.page];
  return (
    <EngineContext.Provider value={engine}>
      <ScopeContext.Provider value={scope}>
        <SchemaNodes nodes={bundle.site.chrome.before} registry={registry} />
        <main>{page && <SchemaNodes nodes={page.children} registry={registry} />}</main>
        <SchemaNodes nodes={bundle.site.chrome.after} registry={registry} />
      </ScopeContext.Provider>
    </EngineContext.Provider>
  );
}
