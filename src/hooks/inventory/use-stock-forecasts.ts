"use client";

import { useCallback } from "react";
import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import { listStockForecasts } from "@/lib/inventory/client";
import type { RiskLevel, StockForecast, StockForecastQuery } from "@/types/inventory";

/** Live forecast for every branch and product pair (or a filtered subset). Keeps the previous rows while a new query loads. */
export function useStockForecasts(query: StockForecastQuery = {}) {
  const { branchId, productId, sort } = query;
  const riskKey = query.risk?.join(",");

  const fetcher = useCallback(
    () =>
      listStockForecasts({
        branchId,
        productId,
        risk: riskKey ? (riskKey.split(",") as RiskLevel[]) : undefined,
        sort,
      }),
    [branchId, productId, riskKey, sort],
  );

  return useLiveQuery<StockForecast[]>(fetcher, { keepPrevious: true });
}
