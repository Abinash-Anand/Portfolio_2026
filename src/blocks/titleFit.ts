import type { CSSProperties } from "react";

/**
 * The longest word of a title as `--title-chars`, so the stylesheet can shrink a cover title on narrow screens until
 * its longest word fits the column, without breaking words (redesign F.7).
 */
export function titleFit(title: string): CSSProperties {
  const longest = Math.max(1, ...title.split(/\s+/).map((word) => word.length));
  return { "--title-chars": longest } as CSSProperties;
}
