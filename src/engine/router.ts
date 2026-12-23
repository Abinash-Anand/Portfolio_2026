import { getPathValue, isPresent, resolvePath, type Scope } from "./bindings.ts";
import type { Route, Site } from "../schema/site.ts";

// History-API router over `site.routes`. The URL decides which page renders and which entity a parameterised route
// addresses; parameters that resolve to nothing (or paths inside a route's `space` that match no route) fall back.
// Owns no rendering, scrolling or focus except the documented restore-on-close in `back()`.

export type RouteMatch = {
  readonly route: Route;
  readonly params: Readonly<Record<string, unknown>>;
};

export type Resolution = { readonly match: RouteMatch; readonly redirect?: string };

function trim(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

/** Path parameters of `pattern` in `path` (both relative to the base, starting with "/"), or null. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const want = trim(pattern).split("/");
  const have = trim(path).split("/");
  if (want.length !== have.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < want.length; index++) {
    const expected = want[index]!;
    const actual = have[index]!;
    if (expected.startsWith(":")) {
      if (actual === "") return null;
      try {
        params[expected.slice(1)] = decodeURIComponent(actual);
      } catch {
        return null;
      }
    } else if (expected !== actual) return null;
  }
  return params;
}

/** Builds a concrete path from a route pattern and parameter values. */
export function buildPath(pattern: string, values: Readonly<Record<string, string>>): string {
  return pattern.replace(/:([a-zA-Z0-9]+)/g, (_, name: string) => encodeURIComponent(values[name] ?? ""));
}

function defaultMatch(routes: readonly Route[]): RouteMatch {
  return { route: routes.find((route) => route.path === "/") ?? routes[0]!, params: {} };
}

/**
 * Which route renders `path`. Parameters are checked against their collection; the entity is exposed as
 * `$params.<as>`. Unknown paths render the root route without a redirect (as before the router existed).
 */
export function resolveRoute(routes: readonly Route[], path: string, scope: Scope, notFound?: Site["notFound"]): Resolution {
  for (const route of routes) {
    if (route.visibleWhen && !isPresent(resolvePath(route.visibleWhen, scope))) continue;
    const raw = matchPath(route.path, path);
    if (!raw) continue;
    const params: Record<string, unknown> = { ...raw };
    for (const [name, spec] of Object.entries(route.params ?? {})) {
      const collection = resolvePath(spec.in, scope);
      const entity = Array.isArray(collection) ? collection.find((entry) => getPathValue(entry, spec.key) === raw[name]) : undefined;
      if (entity === undefined) return { match: defaultMatch(routes), redirect: route.fallback ?? "/" };
      if (spec.as) params[spec.as] = entity;
    }
    return { match: { route, params } };
  }
  const space = routes.find((route) => route.space && (!route.visibleWhen || isPresent(resolvePath(route.visibleWhen, scope))) && (trim(path) === route.space || path.startsWith(`${route.space}/`)));
  if (space) return { match: defaultMatch(routes), redirect: space.fallback ?? "/" };
  if (notFound) return { match: { route: { path: "*", page: notFound.page, title: notFound.title, description: notFound.description }, params: {} } };
  return { match: defaultMatch(routes) };
}

/**
 * `background`: for an overlay route, the path of the page rendered behind it. `cause`: how this state was reached
 * (the shell scrolls to the top on "push", restores the saved position on "pop").
 */
export type State = { readonly path: string; readonly match: RouteMatch; readonly background?: string; readonly cause: "load" | "push" | "pop" | "replace"; readonly scroll?: number };
type HistoryState = { readonly overlay?: boolean; readonly background?: string; readonly scroll?: number } | null;

export class Router {
  private state: State;
  private listeners = new Set<() => void>();
  private pendingBack = false;
  private readonly routes: readonly Route[];
  private readonly base: string;
  private readonly scope: () => Scope;

  private readonly notFound: Site["notFound"];
  /** Resolves once the page's on-demand views have rendered (the renderer passes it in; files and tests need none). */
  private readonly ready: () => Promise<void>;

  constructor(routes: readonly Route[], base: string, scope: () => Scope, notFound?: Site["notFound"], ready: () => Promise<void> = () => Promise.resolve()) {
    this.ready = ready;
    this.routes = routes;
    this.notFound = notFound;
    this.base = base;
    this.scope = scope;
    const path = typeof location === "undefined" ? "/" : this.relative(location.pathname);
    this.state = this.settle(path, "load");
  }

  /** Base-relative path ("/projects/x") → document href ("<base>projects/x"). */
  href(path: string): string {
    return `${this.base}${path.replace(/^\//, "")}`;
  }

  current(): State {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    if (this.listeners.size === 1 && typeof window !== "undefined") window.addEventListener("popstate", this.onPop);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("popstate", this.onPop);
    };
  }

  /** Pushes `path`. `overlay` marks the entry as opened in-app, so `back()` can return to the page behind it. */
  navigate(path: string, options: { overlay?: boolean } = {}): void {
    history.pushState(options.overlay ? { overlay: true, background: this.state.background ?? this.state.path } : null, "", this.href(path));
    this.update(this.settle(path.split("#")[0] || "/", "push"));
  }

  /**
   * Leaves the current entry. After an in-app open this is the browser's Back, so Back, Close and Escape agree. On a
   * directly loaded URL there is nothing behind it: replace with `fallback`, then return the visitor to the link that
   * addresses the closed path (its container scrolled into view, the link focused after overlay focus restoration).
   */
  back(fallback: string): void {
    if (this.pendingBack) return;
    if ((history.state as HistoryState)?.overlay) {
      this.pendingBack = true;
      history.back();
      return;
    }
    const { route, params } = this.state.match;
    const raw = Object.fromEntries(Object.entries(params).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    const closed = route.path === "/" || route.path === "*" ? this.state.path : buildPath(route.path, raw);
    history.replaceState(null, "", `${this.href(fallback)}${location.search}`);
    this.update(this.settle(fallback, "replace"));
    if (trim(closed) === trim(fallback)) return;
    const href = this.href(closed);
    // Closed right after a direct load, the page underneath may still be rendering its views, and the first matching
    // link would then be a later one (an event's link instead of the project's): look once they have rendered.
    void this.ready().then(() => {
      const link = document.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`);
      // A container that moves its content itself (the projects dolly travels sideways) can take over with `reveal`.
      if (link?.dispatchEvent(new Event("reveal", { bubbles: true, cancelable: true }))) link.parentElement?.scrollIntoView({ block: "start", behavior: "instant" });
      requestAnimationFrame(() => link?.focus({ preventScroll: true }));
    });
  }

  private onPop = () => {
    this.pendingBack = false;
    // Read the saved position now: a scroll event before the page re-renders would overwrite it in history.state.
    const scroll = (history.state as HistoryState)?.scroll;
    const next = this.settle(this.relative(location.pathname), "pop");
    this.update(typeof scroll === "number" ? { ...next, scroll } : next);
  };

  private settle(path: string, cause: State["cause"]): State {
    const resolved = resolveRoute(this.routes, path, this.scope(), this.notFound);
    let { match } = resolved;
    if (resolved.redirect !== undefined) {
      if (typeof history !== "undefined") history.replaceState(null, "", `${this.href(resolved.redirect)}${location.search}`);
      path = resolved.redirect;
      match = resolveRoute(this.routes, path, this.scope(), this.notFound).match;
    }
    if (!match.route.overlay) return { path, match, cause };
    const stored = typeof history === "undefined" ? undefined : (history.state as HistoryState)?.background;
    return { path, match, cause, background: stored ?? match.route.fallback ?? "/" };
  }

  /** The route of the page to render: the background page under an overlay route, else the route itself. */
  page(state: State = this.state): RouteMatch {
    return state.background === undefined ? state.match : resolveRoute(this.routes, state.background, this.scope(), this.notFound).match;
  }

  private update(next: State) {
    this.state = next;
    this.listeners.forEach((listener) => listener());
  }

  private relative(pathname: string): string {
    return pathname.startsWith(this.base) ? `/${pathname.slice(this.base.length)}` : pathname;
  }
}
