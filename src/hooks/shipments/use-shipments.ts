"use client";

import { useCallback } from "react";
import { listShipments } from "@/lib/shipments/client";
import type { ListMeta, Shipment, ShipmentListQuery } from "@/types/shipment";
import { useLiveQuery } from "./use-live-query";

/** Live, filtered, paginated shipment list. Keeps the previous page while a new query loads. */
export function useShipments(query: ShipmentListQuery = {}) {
  const { search, status, sort, order, page, pageSize } = query;
  const statusKey = status?.join(",");

  const fetcher = useCallback(
    () =>
      listShipments({
        search,
        status: statusKey ? (statusKey.split(",") as ShipmentListQuery["status"]) : undefined,
        sort,
        order,
        page,
        pageSize,
      }),
    [search, statusKey, sort, order, page, pageSize],
  );

  return useLiveQuery<{ items: Shipment[]; meta: ListMeta }>(fetcher, { keepPrevious: true });
}
