import type { MouseEvent as ReactMouseEvent } from "react";
import type { Action } from "../schema/node.ts";
import { AnalyticsEventSchema } from "../schema/analytics.ts";
import { fillTemplate, resolvePath, resolveValue, type Scope } from "./bindings.ts";
import type { Engine } from "./context.ts";
import { scrollIntoViewUnheld } from "./motion.ts";

// The action dispatcher. Components never perform effects themselves: they report a trigger (with the item it
// concerns) and the node's declarative `actions` decide what happens.

export type Payload = { readonly item?: unknown; readonly index?: number };

export type NodeActions = {
  /** Runs every action bound to `trigger`. */
  emit(trigger: string, payload?: Payload): void;
  /** The document href of the trigger's `navigate` action, so in-app navigation is still a real link. */
  href(trigger: string, payload?: Payload): string | undefined;
  /**
   * Click handler for such a link: a plain primary click runs the actions in place (and cancels the native
   * navigation); modified and middle clicks keep native behaviour (new tab/window) and run nothing.
   */
  link(trigger: string, payload?: Payload): (event: ReactMouseEvent<HTMLAnchorElement>) => void;
};

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[schema] ${message}`);
}

/** A same-site path ("/projects/x", "/#work"); never "//host" or a scheme. Pages can come from the dashboard. */
export const isSitePath = (path: string) => /^\/(?!\/)/.test(path) && !/[\\\s]/.test(path);
/** External links open only over https (or as mail). */
export const isExternalHref = (href: string) => /^(https:\/\/|mailto:)/i.test(href);

export function runAction(action: Action, scope: Scope, engine: Engine): void {
  switch (action.type) {
    case "navigate": {
      const to = fillTemplate(action.to, scope);
      if (!isSitePath(to)) { warnOnce(`navigate to ${JSON.stringify(to)} is not a site path`); return; }
      engine.router.navigate(to, { overlay: action.overlay });
      return;
    }
    case "back":
      engine.router.back(action.fallback);
      return;
    case "openModal":
      engine.modals.open(action.modal, resolvePath(action.item, scope));
      return;
    case "closeModal":
      engine.modals.close(action.modal);
      return;
    case "track": {
      const event = AnalyticsEventSchema.safeParse(Object.fromEntries(Object.entries(action.event).map(([key, value]) => [key, resolveValue(value, scope)])));
      if (event.success) engine.analytics.track(event.data);
      else warnOnce(`track action ${JSON.stringify(action.event)} does not produce a valid analytics event`);
      return;
    }
    case "openExternal": {
      const href = fillTemplate(action.href, scope);
      if (!isExternalHref(href)) { warnOnce(`openExternal ${JSON.stringify(href)} is not an https or mailto link`); return; }
      window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    case "scrollTo": {
      const target = document.getElementById(action.target);
      if (target) scrollIntoViewUnheld(target, { behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
  }
}

export function createNodeActions(actions: readonly Action[], scope: Scope, engine: Engine): NodeActions {
  const scoped = (payload?: Payload): Scope => (payload ? { ...scope, ...("item" in payload ? { item: payload.item } : {}), ...("index" in payload ? { index: payload.index } : {}) } : scope);
  const bound = (trigger: string) => actions.filter((action) => action.trigger === trigger);
  const emit = (trigger: string, payload?: Payload) => {
    const scopeForPayload = scoped(payload);
    for (const action of bound(trigger)) runAction(action, scopeForPayload, engine);
  };
  return {
    emit,
    href(trigger, payload) {
      const navigate = bound(trigger).find((action) => action.type === "navigate");
      if (!navigate) return undefined;
      const to = fillTemplate(navigate.to, scoped(payload));
      return isSitePath(to) ? engine.router.href(to) : undefined;
    },
    link(trigger, payload) {
      return (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (bound(trigger).some((action) => action.type === "navigate")) event.preventDefault();
        emit(trigger, payload);
      };
    },
  };
}
