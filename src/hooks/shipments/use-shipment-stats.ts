"use client";

import { getShipmentStats } from "@/lib/shipments/client";
import type { ShipmentStats } from "@/types/shipment";
import { useLiveQuery } from "./use-live-query";

/** Live dashboard statistics. */
export function useShipmentStats() {
  return useLiveQuery<ShipmentStats>(getShipmentStats);
}
