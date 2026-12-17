import { ArrowRight, PackageOpen } from "lucide-react";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { StatusBadge } from "@/components/shared/status-badge";

const delivered = [2, 3, 4, 5, 4, 6, 5];
const days = [4, 6, 3, 7, 5, 8, 6].map((created, i) => ({
  date: `2026-12-${11 + i}`, created, delivered: delivered[i],
}));

export function ProductPreview() {
  return (
    <section aria-label="Product preview" className="overflow-hidden rounded-lg border bg-background ring-4 ring-border/40">
      <header className="flex items-center justify-between border-b px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold"><PackageOpen size={18} />Shipment overview</h2>
        <small className="rounded-md border px-2 py-1 text-muted-foreground">Sample data</small>
      </header>
      <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[2fr_3fr]">
        <article className="rounded-lg border">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed p-4">
            <span className="font-mono text-sm">DM-1001</span><StatusBadge status="in_transit" />
          </header>
          <div className="p-5">
            <h3 className="text-lg font-semibold">Copy paper, A4</h3>
            <dl className="mt-8 flex flex-wrap items-center gap-3">
              <div><dt className="text-xs text-muted-foreground">Origin</dt><dd className="mt-1 text-xl">Scranton</dd></div>
              <ArrowRight size={18} aria-hidden className="text-muted-foreground" />
              <div><dt className="text-xs text-muted-foreground">Destination</dt><dd className="mt-1 text-xl">Utica</dd></div>
            </dl>
          </div>
        </article>
        <ActivityChart days={days} />
      </div>
    </section>
  );
}
