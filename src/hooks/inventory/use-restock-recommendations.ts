"use client";

import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import { listStockForecasts } from "@/lib/inventory/client";
import { recommendationsOf } from "@/lib/inventory/queries";
import type { StockForecast } from "@/types/inventory";

const fetchRecommendations = () => listStockForecasts().then(recommendationsOf);

/** Live forecasts that have a recommendation: critical first, then soonest order-by. */
export function useRestockRecommendations() {
  return useLiveQuery<StockForecast[]>(fetchRecommendations, { keepPrevious: true });
}
