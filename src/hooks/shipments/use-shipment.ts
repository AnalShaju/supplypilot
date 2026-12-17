"use client";

import { useCallback } from "react";
import { getShipment } from "@/lib/shipments/client";
import type { Shipment } from "@/types/shipment";
import { useLiveQuery } from "./use-live-query";

/** One live shipment. `data` is null once loaded when the id does not exist. */
export function useShipment(id: string) {
  const fetcher = useCallback(() => getShipment(id), [id]);
  return useLiveQuery<Shipment | null>(fetcher);
}
