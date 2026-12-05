// Loads the real presentation layer (src/App.tsx and everything it imports) for server-side rendering in node:test,
// transpiling TypeScript/TSX on demand. Only true platform seams are replaced: the scroll engine (a browser effect),
// createPortal (no DOM), and the two modules that use Vite's import.meta.glob (content snapshot, site bundle).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, relative, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";

export const root = resolve(import.meta.dirname, "../..");
const nodeRequire = createRequire(import.meta.url);

/** Every presentation source file (components, engine, registry, shell), for static checks. */
export function presentationFiles() {
  const files = [resolve(root, "src/App.tsx")];
  for (const directory of ["src/blocks", "src/chrome", "src/primitives", "src/engine", "src/registry"]) {
    for (const name of readdirSync(resolve(root, directory))) if (/\.tsx?$/.test(name)) files.push(resolve(root, directory, name));
  }
  return files.map((path) => ({ path: relative(root, path).replaceAll("\\", "/"), source: readFileSync(path, "utf8") }));
}

/** A CommonJS loader over the repository's TypeScript sources. `mocks` are keyed by repository path without extension. */
export function createLoader(mocks = {}) {
  const cache = new Map();
  const resolveFile = (specifier, from) => {
    const base = resolve(dirname(from), specifier);
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    throw new Error(`Cannot resolve ${specifier} from ${relative(root, from).replaceAll("\\", "/")}`);
  };
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const key = relative(root, file).replaceAll("\\", "/").replace(/\.(tsx?|json)$/, "");
    const module = { exports: {} };
    cache.set(file, module);
    if (key in mocks) {
      module.exports = typeof mocks[key] === "function" ? mocks[key](load) : mocks[key];
      return module.exports;
    }
    if (file.endsWith(".json")) {
      module.exports = JSON.parse(readFileSync(file, "utf8"));
      return module.exports;
    }
    const source = readFileSync(file, "utf8").replaceAll("import.meta.env.BASE_URL", '"/"').replaceAll("import.meta.env.DEV", "false").replaceAll("import.meta.env.PROD", "true");
    const output = ts.transpileModule(source, {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    runInNewContext(output, {
      require: (specifier) => (specifier.startsWith(".") ? load(resolveFile(specifier, file)) : mocks[specifier] ?? nodeRequire(specifier)),
      module, exports: module.exports, console, document: { body: {} },
    }, { filename: file });
    return module.exports;
  };
  return (path) => load(resolve(root, path));
}

/**
 * The website's App with the given default store, plus helpers. Content and the site bundle are the real files
 * (config/site.json, config/pages/*.json); only their Vite glob loading is replaced.
 */
export function loadApp(defaultStore) {
  const load = createLoader({
    "src/useParallaxEngine": { useScrollSceneEngine: () => {} },
    "react-dom": { createPortal: () => null },
    "src/app/application/portfolioProjects": { portfolioStore: defaultStore },
    // The case study view is lazy-loaded in the browser; server rendering in tests uses it directly.
    "src/blocks/CaseStudy": (loadFile) => {
      const { defineComponent } = loadFile(resolve(root, "src/registry/types.ts"));
      const { z } = nodeRequire("zod");
      return { caseStudy: defineComponent({ props: z.looseObject({}), component: loadFile(resolve(root, "src/blocks/CaseStudyView.tsx")).default, triggers: ["onNextOpen"] }) };
    },
    "src/blocks/EventDetail": (loadFile) => {
      const { defineComponent } = loadFile(resolve(root, "src/registry/types.ts"));
      const { z } = nodeRequire("zod");
      return { eventDetail: defineComponent({ props: z.looseObject({}), component: loadFile(resolve(root, "src/blocks/EventDetailView.tsx")).default, triggers: ["onProjectOpen", "onNextOpen"] }) };
    },
    "src/app/application/siteBundle": (loadFile) => {
      const { parseSiteBundle } = loadFile(resolve(root, "src/schema/site.ts"));
      const { parseTheme } = loadFile(resolve(root, "src/schema/theme.ts"));
      const pages = Object.fromEntries(readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), JSON.parse(readFileSync(resolve(root, "config/pages", name), "utf8"))]));
      return { siteBundle: parseSiteBundle({ site: JSON.parse(readFileSync(resolve(root, "config/site.json"), "utf8")), pages }), theme: parseTheme(JSON.parse(readFileSync(resolve(root, "config/theme.json"), "utf8"))) };
    },
  });
  return { App: load("src/App.tsx").default, load };
}

/**
 * The site bundle with other pages' blocks appended to the home page, so one server render at "/" covers them (the
 * home page no longer lists every project; `/projects` does).
 */
export function homeWithPages(load, ...pageIds) {
  const read = (path) => JSON.parse(readFileSync(resolve(root, path), "utf8"));
  const pages = Object.fromEntries(readdirSync(resolve(root, "config/pages")).filter((name) => name.endsWith(".json")).map((name) => [name.slice(0, -5), read(`config/pages/${name}`)]));
  pages.home = { ...pages.home, children: [...pages.home.children, ...pageIds.flatMap((id) => pages[id].children)] };
  return load("src/schema/site.ts").parseSiteBundle({ site: read("config/site.json"), pages });
}
