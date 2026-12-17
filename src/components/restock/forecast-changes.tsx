"use client";

import { ArrowRight, History } from "lucide-react";
import Link from "next/link";
import { useForecastEvents } from "@/hooks/inventory";
import { liveShipmentData } from "@/lib/shipments/mode";
import { getBranch, getProduct } from "@/lib/inventory/catalog";
import { formatShipmentDate } from "@/components/shared/eta-text";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ForecastEventReason, RiskLevel } from "@/types/inventory";

const reasonLabels: Record<ForecastEventReason, string> = {
  shipment_created: "Shipment created",
  shipment_delayed: "Shipment delayed",
  shipment_delivered: "Shipment delivered",
  shipment_moved: "Shipment moved",
  restock_approved: "Restock approved",
  demand_spike: "Demand increased",
  inventory_seeded: "Inventory seeded",
};

const riskLabels: Record<RiskLevel, string> = {
  ok: "Healthy",
  watch: "Watch",
  high: "High risk",
  critical: "Critical",
};

export function ForecastChanges() {
  const { data, isLoading, error, refetch } = useForecastEvents();

  return (
    <section aria-labelledby="forecast-changes-title" className="min-w-0 rounded-lg border bg-background">
      <header className="flex items-center gap-3 border-b px-4 py-4 sm:px-5">
        <History size={18} className="shrink-0 text-muted-foreground" aria-hidden />
        <h2 id="forecast-changes-title" className="font-semibold">Recent forecast changes</h2>
      </header>
      {liveShipmentData && <p className="border-b px-4 py-3 text-sm text-muted-foreground sm:px-5">
        This feed shows demo inventory events.
      </p>}
      {isLoading ? (
        <div role="status" className="space-y-3 p-4 sm:p-5">
          <span className="sr-only">Loading forecast changes…</span>
          <Skeleton className="h-5 w-44 max-w-full" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm sm:p-5">
          <p>Could not load forecast changes.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : !data?.length ? (
        <p role="status" className="p-4 text-sm text-muted-foreground sm:p-5">
          No forecast changes yet. Changes will appear here as inventory and shipment forecasts update.
        </p>
      ) : (
        <ol aria-label="Newest forecast changes first" aria-live="polite" aria-relevant="additions" className="divide-y">
          {data.map(event => {
            const branch = getBranch(event.branchId)?.name ?? event.branchId;
            const product = getProduct(event.productId)?.name ?? event.productId;
            const before = event.riskBefore && riskLabels[event.riskBefore];
            const after = riskLabels[event.riskAfter];

            return (
              <li key={event.id} className="grid min-w-0 gap-2 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5">
                <div className="min-w-0 space-y-1 wrap-anywhere">
                  <h3 className="text-sm font-medium">{branch} · {product}</h3>
                  <p className="text-sm text-muted-foreground">{event.message}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span>{reasonLabels[event.reason]}</span>
                    <span className="inline-flex flex-wrap items-center gap-1 rounded-md bg-muted px-2 py-1">
                      <span className="sr-only">Forecast risk</span>
                      {before && before !== after && <>{before}<ArrowRight size={12} aria-label="to" /></>}
                      {after}
                    </span>
                    {event.shipmentId && !liveShipmentData && (
                      <Link className="underline underline-offset-2" href={`/shipments/${event.shipmentId}`}>View shipment</Link>
                    )}
                  </div>
                </div>
                <time dateTime={event.createdAt} className="text-xs text-muted-foreground sm:text-right">
                  {formatShipmentDate(event.createdAt, true)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
