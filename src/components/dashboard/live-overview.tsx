"use client";
import Link from "next/link";
import {useShipmentStats,useShipments} from "@/hooks/shipments";
import {Overview} from "./overview";
import {StatusBadge} from "@/components/shared/status-badge";
import {DataState} from "@/components/shared/data-state";
import {EmptyState} from "@/components/shared/empty-state";
export function LiveOverview(){
 const stats=useShipmentStats(),recent=useShipments({pageSize:5});
 if(!stats.data)return <DataState {...stats}/>;
 return <><Overview stats={stats.data}/><section className="rounded-lg border"><header className="flex items-center justify-between border-b p-4"><h2 className="font-semibold">Recent shipments</h2><Link href="/shipments" className="text-sm underline">View all</Link></header>{recent.data?recent.data.items.length?recent.data.items.map(s=><Link key={s.id} href={"/shipments/"+s.id} className="flex flex-wrap items-center gap-3 border-b p-4 text-sm last:border-0 hover:bg-muted"><b className="font-mono">{s.reference}</b><span className="grow">{s.origin.name} → {s.destination.name}</span><StatusBadge status={s.status}/></Link>):<div className="p-4"><EmptyState title="No recent shipments">Create a shipment to start tracking branch deliveries.</EmptyState></div>:<DataState {...recent}/>}</section></>
}
