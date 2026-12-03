import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { validatePortfolioDocument, validateGeneratedPortfolio } from "../src/app/application/portfolioContract.ts";
import { validatePortfolioMetadata } from "../src/app/application/repositoryContract.ts";
import { createPortfolioRepository } from "../src/app/application/portfolioRepository.ts";
import { PortfolioStore } from "../src/app/application/PortfolioStore.ts";
import { noAnalytics, analyticsPayload } from "../src/app/application/AnalyticsPort.ts";
import * as stackLayout from "../src/stackLayout.ts";
import * as educationMotion from "../src/educationMotion.ts";
import * as projectRoute from "../src/projectRoute.ts";

const root = resolve(import.meta.dirname, "..");
const fixture = JSON.parse(readFileSync(resolve(root, "fixtures/portfolio.fixture.json"), "utf8"));
const clone = () => structuredClone(fixture);
const storeFor = document => new PortfolioStore(createPortfolioRepository(document));
const require = createRequire(import.meta.url);
const appSource = readFileSync(resolve(root, "src/App.tsx"), "utf8");
const compiled = ts.transpileModule(appSource.replaceAll("import.meta.env.BASE_URL", '"/"'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022}}).outputText;
const module = {exports: {}};
const load = name => {
  if (name === "./useParallaxEngine") return {useScrollSceneEngine: () => {}};
  if (name === "./stackLayout") return stackLayout;
  if (name === "./educationMotion") return educationMotion;
  if (name === "./projectRoute") return projectRoute;
  if (name === "./app/application/portfolioProjects") return {portfolioStore: storeFor(fixture)};
  if (name === "./app/application/AnalyticsPort") return {noAnalytics};
  if (name === "react-dom") return {createPortal: () => null};
  if (!["react", "react/jsx-runtime"].includes(name)) throw new Error(`Unexpected presentation dependency: ${name}`);
  return require(name);
};
runInNewContext(compiled, {require: load, module, exports: module.exports, document: {body: {}}, console});
const App = module.exports.default;
const render = document => renderToStaticMarkup(React.createElement(App, {store: storeFor(document)}));

function alternateDocument() {
  const document = clone();
  document.person = {name: "person.alternate", role: "role.alternate", location: "location.alternate", statement: "hero.alternate\nhero.second-line", summary: "summary.alternate", portrait: "/images/portrait.alternate.svg"};
  document.projects = ["project-beta", "project-alpha"].map((slug, index) => ({slug, metadata: {schemaVersion: 1, title: `${slug}.title`, summary: `${slug}.summary`, year: "year.alternate", role: "role.alternate", category: "category.alternate", stack: ["technology.alternate"], order: index, visual: {kind: "nodes", label: `${slug}.visual`}, narrative: {problem: `${slug}.problem`, constraints: `${slug}.constraints`, decision: `${slug}.decision`, result: `${slug}.result`, architecture: [`${slug}.node`]}}, repositoryUrl: null, liveUrl: null}));
  document.experience = [{id: "experience-alternate", company: "company.alternate", role: "role.alternate", period: "period.alternate", tech: "technology.alternate", description: "experience.alternate"}];
  document.technologies = [{label: "stack.alternate", items: [{name: "technology.alternate", usedIn: "project-beta.title"}]}];
  document.services = [{id: "service-alternate", title: "service.alternate", description: "capability.alternate"}];
  document.contact = {...document.contact, email: "contact@fixture.invalid", calendly: "https://calendly.com/fixture-owner/15min", headingLines: ["contact.alternate"], socials: [{label: "social.alternate", href: "https://example.invalid/social"}]};
  return document;
}

test("canonical JSON supplies every fixture narrative, visual and sparse case study", () => {
  assert.equal(validatePortfolioDocument(fixture).fixture, true);
  assert.equal("narratives" in fixture, false);
  const portfolio = storeFor(fixture).portfolio;
  for (const project of portfolio.projects) {
    const source = fixture.projects.find(item => item.slug === project.metadata.slug);
    assert.deepEqual(project.narrative, source.metadata.narrative);
    assert.deepEqual(project.visual, source.metadata.visual);
    assert.deepEqual(project.caseStudy, source.metadata.caseStudyContent);
  }
  assert.ok(portfolio.projects.some(project => project.caseStudy?.results.status === "not-documented"));
  assert.equal(existsSync(resolve(root, "src/app/content/caseStudies.ts")), false);
});

test("the unchanged React components render a structurally different portfolio", () => {
  const html = render(alternateDocument());
  for (const text of ["person.alternate", "hero.alternate", "hero.second-line", "portrait.alternate", "project-beta.title", "project-alpha.title", "company.alternate", "stack.alternate", "technology.alternate", "service.alternate", "contact@fixture.invalid", "contact.alternate", "social.alternate"]) assert.ok(html.includes(text), text);
  assert.ok(html.indexOf("project-beta.title") < html.indexOf("project-alpha.title"));
  assert.equal((html.match(/class="project-row reveal"/g) ?? []).length, 2);
  assert.ok(!html.includes(fixture.person.name));
  assert.ok(!html.includes(fixture.contact.email));
});

test("adding, removing, hiding and reordering fixture projects needs only data changes", () => {
  const document = alternateDocument();
  document.projects.reverse();
  document.projects.forEach((project, index) => { project.metadata.order = index; });
  assert.ok(render(document).indexOf("project-alpha.title") < render(document).indexOf("project-beta.title"));
  document.projects.pop();
  assert.equal((render(document).match(/class="project-row reveal"/g) ?? []).length, 1);
  const extra = structuredClone(document.projects[0]);
  extra.slug = "project-gamma"; extra.metadata.title = "project-gamma.title"; extra.metadata.order = 10;
  document.projects.push(extra);
  assert.ok(render(document).includes("project-gamma.title"));
  extra.metadata.hidden = true;
  assert.ok(!render(document).includes("project-gamma.title"));
  document.projects = [];
  assert.equal((render(document).match(/class="project-row reveal"/g) ?? []).length, 0);
});

test("project metadata validates structured content and fails explicitly", () => {
  const source = fixture.projects.find(project => project.metadata.caseStudyContent).metadata;
  assert.equal(validatePortfolioMetadata(source, "project/portfolio.json"), source);
  for (const change of [metadata => { metadata.narrative.problem = ""; }, metadata => { metadata.caseStudyContent.problem.paragraphs = []; }, metadata => { metadata.caseStudyContent.results.metrics = []; }, metadata => { metadata.caseStudyContent.results.status = "invented"; }, metadata => { metadata.caseStudy = {path: "case-study.json"}; }, metadata => { metadata.caseStudyContent.links = [{kind: "evidence", label: "evidence", href: "javascript:alert(1)"}]; }]) {
    const invalid = structuredClone(source); change(invalid);
    assert.throws(() => validatePortfolioMetadata(invalid, "project/portfolio.json"), /project\/portfolio.json/);
  }
  const document = clone();
  document.projects.find(project => project.metadata.caseStudyContent).metadata.caseStudyContent.projectSlug = "unrelated-project";
  assert.throws(() => validatePortfolioDocument(document), /must match its project slug/);
  const obsolete = clone(); obsolete.narratives = {};
  assert.throws(() => validatePortfolioDocument(obsolete), /narratives: is not supported/);
  const previousVersion = clone(); previousVersion.schemaVersion = 1;
  assert.throws(() => validatePortfolioDocument(previousVersion), /schemaVersion: must equal 2/);
});

test("structured evidence validates references, decisions and sourced metrics", () => {
  const metadata = {schemaVersion: 1, caseStudyContent: {projectSlug: "project-alpha", architecture: {paragraphs: ["architecture"], visualIds: ["flow"]}, technicalDecisions: [{id: "decision", title: "decision", decision: {paragraphs: ["decision"]}}], visuals: [{id: "flow", kind: "data-flow", description: "flow", nodes: [{id: "input", label: "input"}, {id: "output", label: "output"}], connections: [{from: "input", to: "output"}]}], results: {status: "documented", summary: {paragraphs: ["synthetic test result"]}, metrics: [{label: "test metric", value: 1, unit: "test unit", source: {kind: "evidence", label: "synthetic evidence", href: "https://example.invalid/evidence"}}]}}};
  validatePortfolioMetadata(metadata, "synthetic metadata");
  for (const change of [study => { study.visuals[0].connections[0].to = "missing"; }, study => { study.architecture.visualIds = ["missing"]; }, study => { study.technicalDecisions.push(structuredClone(study.technicalDecisions[0])); }, study => { delete study.results.metrics[0].source; }, study => { study.results.metrics[0].value = Infinity; }]) {
    const invalid = structuredClone(metadata); change(invalid.caseStudyContent);
    assert.throws(() => validatePortfolioMetadata(invalid, "synthetic metadata"));
  }
});

test("fixtures cannot masquerade as generated production data", () => {
  assert.throws(() => validateGeneratedPortfolio({schemaVersion: 1, source: {mode: "repository"}, document: fixture}), /fixture content and source mode must agree/);
  assert.throws(() => validateGeneratedPortfolio({schemaVersion: 1, source: {mode: "github"}, document: fixture}), /source/);
  assert.throws(() => validateGeneratedPortfolio({schemaVersion: 1, source: {mode: "fixture"}, document: fixture, projects: []}), /unsupported field/);
  assert.equal(validateGeneratedPortfolio({schemaVersion: 1, source: {mode: "fixture"}, document: fixture}).document.fixture, true);
});

test("contact and analytics remain generic and omit personal payloads", () => {
  const html = render(alternateDocument());
  assert.ok(html.includes('href="mailto:contact@fixture.invalid"'));
  assert.ok(html.includes('href="https://calendly.com/fixture-owner/15min"'));
  assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
  assert.deepEqual(analyticsPayload({name: "contact_click", kind: "calendly", email: "contact@fixture.invalid"}), {kind: "calendly"});
});

test("application source contains no authored fixture identity or registry imports", () => {
  const prohibited = [fixture.person.name, fixture.contact.email, fixture.contact.calendly, fixture.person.summary, ...fixture.experience.flatMap(item => [item.company, item.description]), ...fixture.projects.flatMap(item => [item.slug, item.metadata.title, item.metadata.summary]), ...fixture.projects.filter(item => item.metadata.caseStudyContent?.results?.note).map(item => item.metadata.caseStudyContent.results.note)];
  function audit(directory) {
    for (const entry of readdirSync(directory, {withFileTypes: true})) {
      if (entry.name === "generated") continue;
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {audit(path); continue;}
      if (!/\.(ts|tsx)$/.test(entry.name)) continue;
      const source = readFileSync(path, "utf8");
      for (const value of prohibited) assert.ok(!source.toLowerCase().includes(value.toLowerCase()), `${path}: ${value}`);
      assert.ok(!/getFixtureCaseStudies|content\/caseStudies|content\/portfolioFixture/.test(source), path);
    }
  }
  audit(resolve(root, "src"));
  const authoredValues = [...prohibited, ...fixture.projects.flatMap(item => [item.metadata.year, item.metadata.role, ...item.metadata.stack]), ...fixture.experience.flatMap(item => [item.period, item.tech]), ...fixture.contact.socials.map(item => item.href)];
  const parsed = ts.createSourceFile("App.tsx", appSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function inspect(node) {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && !ts.isImportDeclaration(node.parent)) {
      for (const value of authoredValues) assert.notEqual(node.text.toLowerCase(), value.toLowerCase(), `Authored literal in presentation: ${value}`);
    }
    ts.forEachChild(node, inspect);
  }
  inspect(parsed);
});
