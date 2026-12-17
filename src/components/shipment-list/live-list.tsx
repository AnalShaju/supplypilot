"use client";

import { useAllShipments } from "@/hooks/shipments";
import { DataState } from "@/components/shared/data-state";
import { ShipmentList } from "./shipment-list";

export function LiveList() {
  const query = useAllShipments();
  return query.data ? <ShipmentList items={query.data} /> : <DataState {...query} />;
}
