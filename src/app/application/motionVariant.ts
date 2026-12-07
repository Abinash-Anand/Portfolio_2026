import type { Theme } from "../../schema/theme.ts";
import { motionVariantCss, parseMotionVariants } from "../../schema/motionVariants.ts";
import variantsFile from "../../../config/motion-variants.json";

// Review-only: applies a motion variant chosen with `?variant=<id>` (src/main.tsx loads this module only then). The
// override sits after the theme's own tokens; a small badge names the variant and resets it. Unknown ids do nothing.

export const VARIANT_STYLE_ID = "theme-variant";

export function applyMotionVariant(theme: Theme, name: string, doc: Document = document): boolean {
  let css: string | null = null;
  try {
    css = motionVariantCss(parseMotionVariants(variantsFile, theme), name);
  } catch (error) {
    console.warn("[motion variant]", error);
  }
  if (!css) return false;
  let style = doc.getElementById(VARIANT_STYLE_ID);
  if (!style) {
    style = doc.createElement("style");
    style.id = VARIANT_STYLE_ID;
    doc.head.append(style);
  }
  style.textContent = css;
  const label = variantsFile.variants[name as keyof typeof variantsFile.variants]?.label ?? name;
  const badge = doc.createElement("a");
  badge.className = "motion-variant-badge";
  badge.href = "?variant=off";
  badge.textContent = `Variant ${name.toUpperCase()} · ${label} · reset`;
  doc.body.append(badge);
  return true;
}
