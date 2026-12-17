import { RISK_RANK } from "@/lib/inventory/forecast";
import type {
  InventorySummary,
  RiskLevel,
  StockForecast,
  StockForecastQuery,
} from "@/types/inventory";

const RISKS: RiskLevel[] = ["ok", "watch", "high", "critical"];
const time = (iso: string | null) => (iso === null ? Infinity : Date.parse(iso));
const byIds = (a: StockForecast, b: StockForecast) =>
  a.branchId.localeCompare(b.branchId) || a.productId.localeCompare(b.productId);

/** Filter and sort forecasts. Default sort: critical first, then soonest stockout. */
export function filterAndSortForecasts(
  forecasts: StockForecast[],
  query: StockForecastQuery = {},
): StockForecast[] {
  const { branchId, productId, risk, sort = "risk" } = query;
  const rows = forecasts.filter(
    (f) =>
      (!branchId || f.branchId === branchId) &&
      (!productId || f.productId === productId) &&
      (!risk?.length || risk.includes(f.risk)),
  );
  return rows.sort((a, b) => {
    if (sort === "stockoutAt") return time(a.stockoutAt) - time(b.stockoutAt) || byIds(a, b);
    if (sort === "daysOfCover") {
      return (a.daysOfCover ?? Infinity) - (b.daysOfCover ?? Infinity) || byIds(a, b);
    }
    return (
      RISK_RANK[b.risk] - RISK_RANK[a.risk] || time(a.stockoutAt) - time(b.stockoutAt) || byIds(a, b)
    );
  });
}

/** Forecasts that have a recommendation: critical first, then soonest order-by. */
export function recommendationsOf(forecasts: StockForecast[]): StockForecast[] {
  return forecasts
    .filter((f) => f.recommendation !== null)
    .sort(
      (a, b) =>
        RISK_RANK[b.risk] - RISK_RANK[a.risk] ||
        time(a.recommendation!.orderBy) - time(b.recommendation!.orderBy) ||
        byIds(a, b),
    );
}

export function summarizeForecasts(forecasts: StockForecast[]): InventorySummary {
  const byRisk = Object.fromEntries(RISKS.map((r) => [r, 0])) as Record<RiskLevel, number>;
  let openRecommendations = 0;
  let recommendedQuantity = 0;
  let next: StockForecast | null = null;

  for (const f of forecasts) {
    byRisk[f.risk] += 1;
    if (f.recommendation) {
      openRecommendations += 1;
      recommendedQuantity += f.recommendation.quantityCases;
    }
    if (f.stockoutAt && (!next || Date.parse(f.stockoutAt) < Date.parse(next.stockoutAt!))) next = f;
  }

  return {
    totalItems: forecasts.length,
    byRisk,
    openRecommendations,
    recommendedQuantity,
    nextStockout: next ? { branchId: next.branchId, productId: next.productId, at: next.stockoutAt! } : null,
  };
}
