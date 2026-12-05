import type { Theme } from "../schema/theme.ts";

// Turns a validated theme into CSS custom properties. The same function feeds the static <style> injected into
// index.html at build time (first paint) and applyTheme() at runtime (bundles that carry a different theme, e.g. the
// dashboard preview), so both paths produce identical variables.

export const THEME_STYLE_ID = "theme-tokens";

export function themeVariables(theme: Theme): Array<[string, string]> {
  const vars: Array<[string, string]> = [];
  const add = (prefix: string, record: Record<string, string | number>) => {
    for (const [key, value] of Object.entries(record)) vars.push([`--${prefix}-${key}`, String(value)]);
  };
  add("color", theme.color);
  add("font", theme.font.family);
  add("font-weight", theme.font.weight);
  add("text", theme.text);
  add("tracking", theme.tracking);
  add("leading", theme.leading);
  add("space", theme.space);
  add("radius", theme.radius);
  if (theme.shadow) add("shadow", theme.shadow);
  add("z", theme.z);
  add("ease", theme.motion.ease);
  add("duration", theme.motion.duration);
  return vars;
}

export function themeToCss(theme: Theme): string {
  return `:root{${themeVariables(theme).map(([name, value]) => `${name}:${value}`).join(";")}}`;
}

export function applyTheme(theme: Theme, doc: Document = document): void {
  let style = doc.getElementById(THEME_STYLE_ID);
  if (!style) {
    style = doc.createElement("style");
    style.id = THEME_STYLE_ID;
    doc.head.prepend(style);
  }
  const css = themeToCss(theme);
  if (style.textContent !== css) style.textContent = css;
}
