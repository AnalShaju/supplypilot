"use client";

import { useCallback } from "react";
import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import { getStockForecast } from "@/lib/inventory/client";
import type { StockForecastDetail } from "@/types/inventory";

/** One live forecast with history and projection. `data` is null once loaded when the item does not exist. */
export function useStockForecast(branchId: string, productId: string) {
  const fetcher = useCallback(() => getStockForecast(branchId, productId), [branchId, productId]);
  return useLiveQuery<StockForecastDetail | null>(fetcher);
}
