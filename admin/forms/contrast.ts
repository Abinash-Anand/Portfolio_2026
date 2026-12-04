// WCAG 2.1 contrast ratio between two colours (hex or rgb()), for the Design screen's warnings.
function channels(color: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(color.trim());
  if (hex) {
    const digits = hex[1]!.length === 3 ? [...hex[1]!].map((digit) => digit + digit).join("") : hex[1]!;
    return [0, 2, 4].map((index) => parseInt(digits.slice(index, index + 2), 16)) as [number, number, number];
  }
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(color.trim());
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

const luminance = ([r, g, b]: [number, number, number]) => {
  const [lr, lg, lb] = [r, g, b].map((value) => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
};

/** The contrast ratio (1–21), or null when a colour cannot be read. */
export function contrastRatio(foreground: string, background: string): number | null {
  const [a, b] = [channels(foreground), channels(background)];
  if (!a || !b) return null;
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Text/background pairs the site actually uses, by token name. */
export const contrastPairs: readonly { text: string; background: string; where: string }[] = [
  { text: "ink", background: "paper", where: "Body text" },
  { text: "muted", background: "paper", where: "Secondary text" },
  { text: "muted", background: "surface-sunken", where: "Secondary text in the About section" },
  { text: "light", background: "dark", where: "Text on dark sections" },
  { text: "gray-146", background: "dark", where: "Footer text" },
  { text: "gray-163", background: "dark", where: "Labels on the case study" },
];
