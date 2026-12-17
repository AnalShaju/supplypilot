"use client";

import { useLiveQuery } from "./use-live-query";
import { listShipments } from "@/lib/shipments/client";
import type { Shipment } from "@/types/shipment";

async function fetchAllShipments() {
  const items = new Map<string, Shipment>();
  const pageSize = 100;
  let page = 1;
  while (true) {
    const result = await listShipments({ page, pageSize });
    for (const shipment of result.items) items.set(shipment.id, shipment);
    if (page * pageSize >= result.meta.total || result.items.length === 0) break;
    page += 1;
  }
  return Array.from(items.values());
}

export function useAllShipments() {
  return useLiveQuery(fetchAllShipments);
}
