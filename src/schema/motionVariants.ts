import { z } from "zod";
import { ThemeSchema, type Theme } from "./theme.ts";

// Motion variants for review rounds (docs/motion/HILL_CLIMB.md): alternative values for the theme's motion tokens,
// tried with `?variant=<id>` and compared side by side against the current theme. A variant may only change tokens the
// theme already has, with values from the theme's own grammar, so it cannot inject CSS or invent tokens. The winner of a
// round is copied into config/theme.json; this file then holds the next round's candidates.

const id = z.string().regex(/^[a-z][a-z0-9-]*$/, "variant ids are lowercase words joined by hyphens");

export const MotionVariantsSchema = z.strictObject({
  round: z.number().int().positive(),
  variants: z.record(id, z.strictObject({
    label: z.string().min(1),
    change: z.string().min(1),
    motion: ThemeSchema.shape.motion.partial(),
  })),
});

export type MotionVariants = z.infer<typeof MotionVariantsSchema>;

/** Validates the file and checks that every token a variant sets exists in the theme. */
export function parseMotionVariants(input: unknown, theme: Theme): MotionVariants {
  const file = MotionVariantsSchema.parse(input);
  for (const [name, variant] of Object.entries(file.variants)) {
    for (const group of ["ease", "duration"] as const) {
      for (const key of Object.keys(variant.motion[group] ?? {})) {
        if (!(key in theme.motion[group])) throw new Error(`motion variant ${name}: the theme has no ${group} token "${key}"`);
      }
    }
  }
  return file;
}

/** The CSS that overrides the theme's motion tokens for one variant, or null when the id is unknown. */
export function motionVariantCss(file: MotionVariants, name: string): string | null {
  const variant = file.variants[name];
  if (!variant) return null;
  const declarations = (["ease", "duration"] as const).flatMap((group) =>
    Object.entries(variant.motion[group] ?? {}).map(([key, value]) => `--${group}-${key}:${value}`));
  return `:root:root{${declarations.join(";")}}`;
}
