"use client";

import { listRestockApprovals } from "@/lib/inventory/client";
import { useLiveQuery } from "@/hooks/shipments/use-live-query";
import type { RestockApproval } from "@/types/inventory";

/** Live approval history, newest first. */
export function useRestockApprovals() {
  return useLiveQuery<RestockApproval[]>(listRestockApprovals);
}
