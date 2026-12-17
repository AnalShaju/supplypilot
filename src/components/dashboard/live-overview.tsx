"use client";

import Link from "next/link";
import { useShipments, useShipmentStats } from "@/hooks/shipments";
import { Overview } from "./overview";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataState } from "@/components/shared/data-state";

export function LiveOverview() {
  const stats = useShipmentStats();
  const recent = useShipments({ pageSize: 5 });

  return <>
    {stats.data ? <Overview stats={stats.data} /> : <DataState {...stats} />}
    <section className="min-w-0 rounded-lg border">
      <header className="flex items-center justify-between border-b p-4">
        <h2 className="font-semibold">Recent shipments</h2>
        <Link href="/shipments" className="text-sm underline">View all</Link>
      </header>
      {recent.data ? recent.data.items.length ? recent.data.items.map(shipment => (
        <Link key={shipment.id} href={"/shipments/" + shipment.id}
          className="flex flex-wrap items-center gap-3 border-b p-4 text-sm last:border-0 hover:bg-muted">
          <strong className="font-mono">{shipment.reference}</strong>
          <span className="min-w-0 grow">{shipment.origin.name} → {shipment.destination.name}</span>
          <StatusBadge status={shipment.status} />
        </Link>
      )) : <p className="p-4 text-sm text-muted-foreground">Create a shipment to see it here.</p>
        : <DataState {...recent} />}
    </section>
  </>;
}
