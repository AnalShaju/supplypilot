"use client";

import Link from "next/link";
import { StatusBadge, statuses, type Status } from "@/components/shared/status-badge";
import { EtaText } from "@/components/shared/eta-text";
import { EmptyState } from "@/components/shared/empty-state";
import { DataState } from "@/components/shared/data-state";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Shipment, ShipmentListQuery, ShipmentStatus } from "@/types/shipment";

type ShipmentData = {
  items: Shipment[];
  meta: { total: number; page: number; pageSize: number };
};

type Props = {
  data: ShipmentData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  search: string;
  status: ShipmentStatus | "";
  sort: NonNullable<ShipmentListQuery["sort"]>;
  order: NonNullable<ShipmentListQuery["order"]>;
  page: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: ShipmentStatus | "") => void;
  onSortChange: (
    sort: NonNullable<ShipmentListQuery["sort"]>,
    order: NonNullable<ShipmentListQuery["order"]>,
  ) => void;
  onPageChange: (page: number) => void;
};

export function ShipmentList({
  data,
  isLoading,
  error,
  refetch,
  search,
  status,
  sort,
  order,
  page,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onPageChange,
}: Props) {
  const pages = Math.max(1, Math.ceil((data?.meta.total ?? 0) / (data?.meta.pageSize ?? 20)));
  const sortValue = `${sort}-${order}`;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Input
          className="min-w-52 flex-1 sm:max-w-sm"
          aria-label="Search shipments"
          placeholder="Search reference or city"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <select
          className="min-h-9 rounded-md border bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Filter by status"
          value={status}
          onChange={(event) => onStatusChange(event.target.value as ShipmentStatus | "")}
        >
          <option value="">All statuses</option>
          {(Object.entries(statuses) as [Status, (typeof statuses)[Status]][]).map(([key, item]) => (
            <option key={key} value={key}>{item.label}</option>
          ))}
        </select>
        <select
          className="min-h-9 rounded-md border bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Sort shipments"
          value={sortValue}
          onChange={(event) => {
            const [nextSort, nextOrder] = event.target.value.split("-") as [
              NonNullable<ShipmentListQuery["sort"]>,
              NonNullable<ShipmentListQuery["order"]>,
            ];
            onSortChange(nextSort, nextOrder);
          }}
        >
          <option value="createdAt-desc">Newest created</option>
          <option value="createdAt-asc">Oldest created</option>
          <option value="eta-asc">Earliest ETA</option>
          <option value="eta-desc">Latest ETA</option>
        </select>
      </div>

      {isLoading && !data ? (
        <DataState error={null} refetch={refetch} />
      ) : error ? (
        <DataState error={error} refetch={refetch} />
      ) : !data?.items.length ? (
        <EmptyState title="No matching shipments">Adjust your filters or create a shipment.</EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  {["Reference", "Status", "Origin", "Destination", "ETA"].map((label) => (
                    <th className="p-3" key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr className="border-t" key={row.id}>
                    <td className="p-3"><Link className="font-mono underline" href={`/shipments/${row.id}`}>{row.reference}</Link></td>
                    <td className="p-3"><StatusBadge status={row.status} /></td>
                    <td className="p-3">{row.origin.name}</td>
                    <td className="p-3">{row.destination.name}</td>
                    <td className="p-3"><EtaText eta={row.eta} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Button variant="outline" disabled={page === 1} onClick={() => onPageChange(page - 1)}>Previous</Button>
            <span>Page {page} of {pages}</span>
            <Button variant="outline" disabled={page >= pages} onClick={() => onPageChange(page + 1)}>Next</Button>
            <span className="text-muted-foreground">{data.meta.total} shipments</span>
          </div>
        </>
      )}
    </>
  );
}
