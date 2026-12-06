// The locked baseline (BASELINE.md): an inventory of everything the product has, so a test can prove that later work
// only adds. `node scripts/baseline.mjs` prints the current inventory; `--write <name>` saves it as baseline/<name>.json
// (only with the owner's approval, see BASELINE.md "Changing the baseline").
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const json = (path) => JSON.parse(read(path));
const sorted = (values) => [...new Set(values)].sort();

function files(directory, pattern) {
  const out = [];
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      if (name === "node_modules" || name === "dist") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (pattern.test(name)) out.push(relative(root, path).replaceAll("\\", "/"));
    }
  };
  walk(join(root, directory));
  return out.sort();
}

/** Every key path in a JSON value; array items share the path `[]`. */
function keyPaths(value, prefix = "", out = new Set()) {
  if (Array.isArray(value)) value.forEach((item) => keyPaths(item, `${prefix}[]`, out));
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const path = prefix ? `${prefix}.${key}` : key;
      out.add(path);
      keyPaths(child, path, out);
    }
  }
  return out;
}

/** Node types used anywhere in a page document. */
function nodeTypes(value, out = new Set()) {
  if (Array.isArray(value)) value.forEach((item) => nodeTypes(item, out));
  else if (value && typeof value === "object") {
    if (typeof value.type === "string") out.add(value.type);
    Object.values(value).forEach((child) => nodeTypes(child, out));
  }
  return out;
}

function apiEndpoints() {
  const out = [];
  for (const path of files("apps/api/src", /\.controller\.ts$/)) {
    const source = read(path);
    const controller = /@Controller\(\s*"([^"]*)"\s*\)/.exec(source)?.[1] ?? "";
    for (const match of source.matchAll(/@(Get|Post|Put|Patch|Delete)\(\s*(?:"([^"]*)")?\s*\)/g)) {
      out.push(`${match[1].toUpperCase()} /${[controller, match[2]].filter(Boolean).join("/")}`);
    }
  }
  return sorted(out);
}

/** Every field path of a Zod schema (objects, arrays as `[]`, optional/nullable/default unwrapped, unions merged). */
function schemaPaths(schema, prefix = "", out = new Set(), seen = new Set()) {
  const def = schema?._zod?.def;
  if (!def || seen.has(schema)) return out;
  seen = new Set(seen).add(schema);
  if (def.type === "object") {
    for (const [key, child] of Object.entries(def.shape)) {
      const path = prefix ? `${prefix}.${key}` : key;
      out.add(path);
      schemaPaths(child, path, out, seen);
    }
  } else if (def.type === "array") schemaPaths(def.element, `${prefix}[]`, out, seen);
  else if (def.type === "record") schemaPaths(def.valueType, `${prefix}{}`, out, seen);
  else if (def.type === "union") def.options.forEach((option) => schemaPaths(option, prefix, out, seen));
  else if (def.innerType) schemaPaths(def.innerType, prefix, out, seen);
  else if (def.in) schemaPaths(def.in, prefix, out, seen);
  else if (def.getter) schemaPaths(def.getter(), prefix, out, seen);
  return out;
}

export async function inventory() {
  const registry = read("src/registry/registeredTypes.ts");
  const registered = [...registry.matchAll(/"([a-z_]+)"/g)].map((match) => match[1]);
  const site = json("config/site.json");
  const theme = json("config/theme.json");
  const pages = Object.fromEntries(
    readdirSync(join(root, "config/pages")).filter((name) => name.endsWith(".json")).sort()
      .map((name) => [name.replace(/\.json$/, ""), sorted(nodeTypes(json(`config/pages/${name}`)))]),
  );
  const migrations = Object.fromEntries(
    files("apps/api/src/database/migrations", /\.ts$/).map((path) => [path.split("/").pop(), createHash("sha256").update(read(path)).digest("hex")]),
  );
  return {
    registeredTypes: sorted(registered),
    routes: sorted(site.routes.map((route) => route.path)),
    pages,
    themeTokens: sorted(keyPaths(theme)),
    siteKeys: sorted(keyPaths(site.chrome ?? {})),
    contentFields: sorted(schemaPaths((await import("../src/schema/content.ts")).PortfolioDocumentSchema)),
    apiEndpoints: apiEndpoints(),
    migrations,
    dashboardScreens: files("admin", /\.tsx?$/),
    blocks: files("src/blocks", /\.tsx?$/),
    primitives: files("src/primitives", /\.tsx?$/),
    tests: sorted([...files("tests", /\.(test|spec)\.(mjs|ts)$/), ...files("e2e", /\.spec\.ts$/), ...files("e2e-dashboard", /\.spec\.ts$/), ...files("apps/api/test", /\.test\.ts$/)]),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = await inventory();
  const at = process.argv.indexOf("--write");
  if (at > 0) {
    const name = process.argv[at + 1];
    if (!name) throw new Error("--write needs a baseline name, e.g. 2026-12-06");
    mkdirSync(join(root, "baseline"), { recursive: true });
    writeFileSync(join(root, "baseline", `${name}.json`), `${JSON.stringify({ name, ...data }, null, 2)}\n`);
    console.log(`wrote baseline/${name}.json`);
  } else console.log(JSON.stringify(data, null, 2));
}
