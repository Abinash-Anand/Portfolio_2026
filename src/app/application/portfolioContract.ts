import type { PortfolioDocument } from "../domain/portfolioData.ts";
import { GeneratedPortfolioSchema, PortfolioDocumentSchema, parseWith } from "../../schema/content.ts";

// Site document contract; the rules live in the shared Zod schema (src/schema/content.ts).
export function validatePortfolioDocument(value: unknown, source = "portfolio.json"): PortfolioDocument {
  return parseWith(PortfolioDocumentSchema, value, source) as unknown as PortfolioDocument;
}

/** The build's generated snapshot: the validated root document, from this repository (production), the fixture or a dashboard publish. */
export function validateGeneratedPortfolio(value: unknown): { document: PortfolioDocument } {
  const name = "generated portfolio.json";
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${name}: missing generated data; run \`pnpm content\` (or \`pnpm content:fixture\` for local fixture data)`);
  if (Object.keys(value).some((key) => !["schemaVersion", "source", "document", "presentation"].includes(key))) throw new Error(`${name}: unsupported field`);
  const snapshot = parseWith(GeneratedPortfolioSchema, value, name);
  const document = validatePortfolioDocument(snapshot.document, `${name}.document`);
  if ((snapshot.source.mode === "fixture") !== document.fixture) throw new Error(`${name}.source: fixture content and source mode must agree`);
  return { document };
}
