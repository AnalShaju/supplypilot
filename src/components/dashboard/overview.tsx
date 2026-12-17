import { ActivityChart } from "./activity-chart";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusChart } from "./status-chart";
import { type Status } from "@/components/shared/status-badge";
export type Stats = {total:number;active:number;onTimeRate:number|null;avgDelayMinutes:number;byStatus:Record<Status,number>;last7Days:{date:string;created:number;delivered:number}[]};
export function Overview({stats}:{stats:Stats | null}) {
  if (!stats) return <><dl className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">{["Total shipments","Active","Delayed","On-time rate","Average delay"].map(label => <div key={label} className="rounded-lg border p-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-2 text-3xl" aria-label="Unavailable">—</dd></div>)}</dl><EmptyState title="Shipment statistics unavailable">Check back once the shipment data connection is ready.</EmptyState></>;
  if (!stats.total) return <EmptyState title="No shipments yet">Create a shipment to start tracking branch deliveries.</EmptyState>;
  return <><dl className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">{Object.entries({"Total shipments":stats.total,Active:stats.active,Delayed:stats.byStatus.delayed,"On-time rate":stats.onTimeRate===null?"—":Math.round(stats.onTimeRate*100)+"%","Average delay":Math.round(stats.avgDelayMinutes)+" min"}).map(([label,value])=><div key={label} className="rounded-lg border p-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-2 text-3xl font-medium">{value}</dd></div>)}</dl><div className="grid gap-4 lg:grid-cols-[2fr_1fr]"><ActivityChart days={stats.last7Days}/><StatusChart counts={stats.byStatus} /></div></>;
}
