"use client";

import { getInventorySummary } from "@/lib/inventory/client";
import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import type { InventorySummary } from "@/types/inventory";

/** Live headline numbers for the inventory dashboard and the sidebar badge. */
export function useInventorySummary() {
  return useLiveQuery<InventorySummary>(getInventorySummary);
}
