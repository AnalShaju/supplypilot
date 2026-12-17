"use client";

import { useCallback } from "react";
import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import { listForecastEvents } from "@/lib/inventory/client";
import type { ForecastEvent } from "@/types/inventory";

/** Live feed of forecast changes, newest first. Default 20, max 100. */
export function useForecastEvents(limit?: number) {
  const fetcher = useCallback(() => listForecastEvents(limit), [limit]);
  return useLiveQuery<ForecastEvent[]>(fetcher);
}
