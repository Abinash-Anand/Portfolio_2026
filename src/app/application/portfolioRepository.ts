import type { Portfolio } from "../domain/portfolioData.ts";
import { validatePortfolioDocument } from "./portfolioContract.ts";
import { normalizePortfolio } from "./normalizePortfolio.ts";

export interface PortfolioRepository {
  getPortfolio(): Portfolio;
}
export function createPortfolioRepository(document: unknown): PortfolioRepository {
  const portfolio = normalizePortfolio(validatePortfolioDocument(document));
  return {getPortfolio: () => portfolio};
}
