import { z } from "zod";

// Design-token schema for config/theme.json. Every value is validated against a narrow grammar so a theme (from the
// repository or, later, the dashboard) can never inject arbitrary CSS: no semicolons, braces, url() or expressions.

const tokenKey = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "token names are lowercase words joined by hyphens");
const num = String.raw`-?(?:\d+|\d*\.\d+)`;
const length = new RegExp(String.raw`^(?:0|${num}(?:px|rem|em|vw|vh|svh|%))$`);
const fluid = new RegExp(String.raw`^clamp\(\s*${num}(?:px|rem)\s*,\s*${num}(?:vw|vh|svh)\s*,\s*${num}(?:px|rem)\s*\)$`);
const color = /^(?:#[0-9a-f]{3}|#[0-9a-f]{6}|#[0-9a-f]{8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\))$/i;
const tracking = new RegExp(String.raw`^(?:0|${num}em)$`);
const ease = new RegExp(String.raw`^(?:linear|ease|ease-in|ease-out|ease-in-out|cubic-bezier\(\s*${num}\s*,\s*${num}\s*,\s*${num}\s*,\s*${num}\s*\))$`);
const fontStack = /^[A-Za-z0-9 ,"'-]+$/;
const previewShadow = /^0\s+24px\s+48px\s+-24px\s+color-mix\(in srgb,\s*var\(--color-ink\)\s+45%,\s*transparent\)$/;

const scale = <T extends z.ZodType>(value: T) => z.record(tokenKey, value);

export const ThemeSchema = z
  .object({
    version: z.literal(1),
    color: scale(z.string().regex(color, "a hex or rgb()/rgba() colour")),
    font: z.object({
      family: scale(z.string().regex(fontStack, "a font stack of names, commas and quotes")),
      weight: scale(z.number().int().min(100).max(900)),
    }).strict(),
    text: scale(z.string().refine((value) => length.test(value) || fluid.test(value), "a length or clamp(min, fluid, max)")),
    tracking: scale(z.string().regex(tracking, "an em letter-spacing")),
    leading: scale(z.number().positive().max(4)),
    space: scale(z.string().regex(length, "a length")),
    radius: scale(z.string().regex(length, "a length")),
    shadow: scale(z.string().regex(previewShadow, "the approved ink preview shadow token" )).optional(),
    z: scale(z.number().int().min(-1).max(10000)),
    motion: z.object({
      ease: scale(z.string().regex(ease, "a CSS easing")),
      duration: scale(z.string().regex(/^\d+ms$/, "a duration in ms")),
    }).strict(),
  })
  .strict();

export type Theme = z.infer<typeof ThemeSchema>;

export function parseTheme(input: unknown): Theme {
  const result = ThemeSchema.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  throw new Error(`Invalid theme at ${issue.path.join(".") || "(root)"}: ${issue.message}`);
}
