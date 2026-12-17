"use client";

import { useCallback } from "react";
import { getShipmentEvents } from "@/lib/shipments/client";
import type { ShipmentEvent } from "@/types/shipment";
import { useLiveQuery } from "./use-live-query";

/** Live tracking history, newest first. `error.code` is NOT_FOUND for an unknown id. */
export function useShipmentEvents(id: string) {
  const fetcher = useCallback(() => getShipmentEvents(id), [id]);
  return useLiveQuery<ShipmentEvent[]>(fetcher);
}
