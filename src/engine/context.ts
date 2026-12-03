import { createContext, useContext } from "react";
import type { AnalyticsPort } from "../app/application/AnalyticsPort.ts";
import type { Scope } from "./bindings.ts";
import type { Router } from "./router.ts";

export type Modals = {
  open(id: string, item: unknown): void;
  close(id: string): void;
};

export type Engine = {
  readonly router: Router;
  readonly modals: Modals;
  readonly analytics: AnalyticsPort;
};

export type Motion = "scene" | "reveal" | "none";

export const EngineContext = createContext<Engine | null>(null);
export const ScopeContext = createContext<Scope>({ content: null });
export const MotionContext = createContext<Motion>("scene");

export function useEngine(): Engine {
  const engine = useContext(EngineContext);
  if (!engine) throw new Error("Schema components must render inside SiteRenderer");
  return engine;
}
