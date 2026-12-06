import { useContext } from "react";
import { MotionContext } from "./context.ts";

// Motion as a token. A node's `style.motion` (inherited by its children) decides whether its scroll choreography and
// entrance reveals are wired into the shared scene engine:
//   scene  → scroll scene + layers + reveal (the default)
//   reveal → one-time entrance reveal only
//   none   → static
// Blocks describe their choreography with `layer({...})`; the values are the block's design, the token decides
// whether it runs. Reduced-motion preferences are still enforced globally by the engine and the stylesheet.

export type LayerSpec = {
  readonly x?: string;
  readonly y?: string;
  readonly scale?: string;
  readonly rotate?: string;
  readonly opacity?: string;
  readonly blur?: string;
  readonly pointer?: string;
  readonly damping?: string;
  /** Share of the travel kept on phones (0–1), for layers the boards mark for phone depth; others are attenuated. */
  readonly phone?: string;
  /** Multiplier on this layer's travel (data-strength), e.g. a band at 0.8× or 1.2× depth. */
  readonly strength?: string;
  readonly phase?: string;
};

type DataAttributes = { readonly [key: `data-${string}`]: string | boolean | undefined };

export type MotionTools = {
  /** "reveal" when entrance reveals are on, otherwise "" (for className composition). */
  readonly reveal: string;
  /** Attributes that make an element a scroll scene. */
  scene(origin?: "visible" | "pinned"): DataAttributes;
  /** Attributes that make an element a layer of its scene. */
  layer(spec: LayerSpec): DataAttributes;
};

const none: DataAttributes = {};

export function useMotion(): MotionTools {
  const motion = useContext(MotionContext);
  const scene = motion === "scene";
  return {
    reveal: motion === "none" ? "" : "reveal",
    scene: (origin) => (scene ? { "data-scroll-scene": true, ...(origin ? { "data-scene-origin": origin } : {}) } : none),
    layer: (spec) => {
      if (!scene) return none;
      const attributes: Record<string, string | boolean> = { "data-scroll-layer": true };
      for (const [key, value] of Object.entries(spec)) if (value !== undefined) attributes[`data-${key}`] = value;
      return attributes as DataAttributes;
    },
  };
}

/** Joins class names, skipping empty ones. */
export function cx(...names: ReadonlyArray<string | false | null | undefined>): string {
  return names.filter(Boolean).join(" ");
}
