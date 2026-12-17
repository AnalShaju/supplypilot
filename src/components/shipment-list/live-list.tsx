"use client";

import { useState } from "react";
import { useShipments } from "@/hooks/shipments";
import type { ShipmentListQuery, ShipmentStatus } from "@/types/shipment";
import { ShipmentList } from "./shipment-list";

const pageSize = 20;

export function LiveList() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ShipmentStatus | "">("");
  const [sort, setSort] = useState<NonNullable<ShipmentListQuery["sort"]>>("createdAt");
  const [order, setOrder] = useState<NonNullable<ShipmentListQuery["order"]>>("desc");
  const [page, setPage] = useState(1);
  const result = useShipments({
    search: search.trim() || undefined,
    status: status ? [status] : undefined,
    sort,
    order,
    page,
    pageSize,
  });

  return (
    <ShipmentList
      {...result}
      search={search}
      status={status}
      sort={sort}
      order={order}
      page={page}
      onSearchChange={(value) => {
        setSearch(value);
        setPage(1);
      }}
      onStatusChange={(value) => {
        setStatus(value);
        setPage(1);
      }}
      onSortChange={(nextSort, nextOrder) => {
        setSort(nextSort);
        setOrder(nextOrder);
        setPage(1);
      }}
      onPageChange={setPage}
    />
  );
}
