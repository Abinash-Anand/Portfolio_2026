import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { parseTheme } from "../src/schema/theme.ts";
import { themeToCss, themeVariables } from "../src/engine/theme.ts";

// Enforces STABILITY_CONTRACT.md §1 "Tokens only": the site stylesheet takes every colour, font, type size, tracking,
// leading, spacing step, radius, layer and motion timing from config/theme.json, and the theme cannot carry CSS.

const root = resolve(import.meta.dirname, "..");
const themeJson = JSON.parse(readFileSync(resolve(root, "config/theme.json"), "utf8"));
// Declarations only: @font-face describes the font files themselves (family name, weight range), not design choices.
const css = readFileSync(resolve(root, "src/index.css"), "utf8").replace(/@font-face\s*\{[^}]*\}/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

const declarations = (property) => [...css.matchAll(new RegExp(`(?<![\\w-])${property}\\s*:\\s*([^;}]+)`, "g"))].map((m) => m[1].trim());

test("config/theme.json is a valid theme", () => {
  const theme = parseTheme(themeJson);
  for (const name of ["paper", "ink", "muted", "line", "dark", "light"]) assert.ok(theme.color[name], `core colour ${name}`);
});

test("every token the stylesheet uses exists in the theme", () => {
  const defined = new Set(themeVariables(parseTheme(themeJson)).map(([name]) => name));
  const prefixes = ["color", "font", "font-weight", "text", "tracking", "leading", "space", "radius", "z", "ease", "duration"];
  const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]).filter((name) => prefixes.some((p) => name.startsWith(`--${p}-`))));
  const missing = [...used].filter((name) => !defined.has(name));
  assert.deepEqual(missing, [], "tokens referenced in src/index.css but not defined in config/theme.json");
});

test("the stylesheet contains no raw design values", () => {
  const offenders = [];
  const flag = (kind, value) => offenders.push(`${kind}: ${value}`);
  const tokenOnly = /^(?:var\(--[a-z0-9-]+\)|calc\(var\(--[a-z0-9-]+\)\s*\+\s*var\(--scene-letter,\s*0em\)\))$/;
  for (const match of css.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\(/g)) flag("colour", match[0]);
  for (const value of declarations("font-size")) if (value !== "0" && !tokenOnly.test(value)) flag("font-size", value);
  for (const value of declarations("font-family")) if (!/^(?:var\(--font-[a-z0-9-]+\)|inherit)$/.test(value)) flag("font-family", value);
  for (const value of declarations("font-weight")) if (!/^var\(--font-weight-[a-z]+\)$/.test(value)) flag("font-weight", value);
  for (const value of declarations("letter-spacing")) if (!tokenOnly.test(value)) flag("letter-spacing", value);
  for (const value of declarations("line-height")) if (!tokenOnly.test(value)) flag("line-height", value);
  for (const value of declarations("border-radius")) if (!tokenOnly.test(value)) flag("border-radius", value);
  for (const value of declarations("z-index")) if (!/^(?:-1|[0-9]|var\(--z-[a-z]+\))$/.test(value)) flag("z-index", value);
  for (const property of ["transition", "transition-delay", "transition-duration", "animation"]) {
    for (const value of declarations(property)) for (const m of value.matchAll(/(?<![\w.-])(\d*\.?\d+)m?s\b/g)) if (!["0", ".01"].includes(m[1])) flag(property, value);
  }
  for (const property of ["margin", "padding", "gap", "row-gap", "column-gap"]) {
    for (const value of [...declarations(property), ...declarations(`${property}-(?:top|right|bottom|left)`)]) {
      for (const m of value.matchAll(/(?<![\w.(-])-?(\d+)px/g)) if (!["0", "1"].includes(m[1])) flag(property, value);
    }
  }
  for (const value of declarations("cubic-bezier")) flag("easing", value);
  if (/cubic-bezier\(/.test(css)) flag("easing", "cubic-bezier() outside the theme");
  assert.deepEqual(offenders, []);
});

test("the stylesheet's :root holds runtime state only", () => {
  const rootBlock = css.match(/:root\s*\{([^}]*)\}/)[1];
  assert.deepEqual([...rootBlock.matchAll(/(--[a-z-]+)\s*:/g)].map((m) => m[1]), ["--progress"]);
});

test("themes cannot inject CSS", () => {
  const attempts = [
    ["color", { ...themeJson.color, ink: "red;}body{display:none" }],
    ["color", { ...themeJson.color, ink: "url(https://example.com/x)" }],
    ["text", { ...themeJson.text, 9: "9px;color:red" }],
    ["space", { ...themeJson.space, gutter: "expression(alert(1))" }],
    ["color", { ...themeJson.color, "Bad Name": "#000" }],
  ];
  for (const [category, value] of attempts) assert.throws(() => parseTheme({ ...themeJson, [category]: value }), /Invalid theme/);
  assert.throws(() => parseTheme({ ...themeJson, extra: {} }), /Invalid theme/);
  const output = themeToCss(parseTheme(themeJson));
  assert.match(output, /^:root\{[^{}]*\}$/);
  assert.match(output, /--color-paper:#f4f4f0/);
});

test("the dashboard's CSP lets its draft preview play videos from the media domain (F.9)", () => {
  // The preview (/admin/preview.html) renders the site with drafts under the dashboard's CSP; `media-src 'self' blob:`
  // blocked every uploaded video there while its poster (img-src https:) still showed.
  const vercel = JSON.parse(readFileSync(resolve(root, "vercel.json"), "utf8"));
  const admin = vercel.headers.find((rule) => rule.source === "/admin/:path*").headers.find((header) => header.key === "Content-Security-Policy").value;
  const nginx = readFileSync(resolve(root, "docker/nginx.conf.template"), "utf8");
  for (const policy of [admin, nginx]) assert.match(policy, /media-src 'self' blob: https:;/);
});
