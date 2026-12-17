"use client";
import Link from "next/link";
import {useShipment,useShipmentEvents} from "@/hooks/shipments";
import {DataState} from "@/components/shared/data-state";
import {StatusBadge} from "@/components/shared/status-badge";
import {EtaText} from "@/components/shared/eta-text";
import {TrackingMap} from "@/components/map/tracking-map";
export function ShipmentDetail({id}:{id:string}){
 const shipment=useShipment(id),history=useShipmentEvents(id),s=shipment.data;
 if(!s)return <><Link href="/shipments" className="text-sm underline">Back to shipments</Link><DataState {...shipment}/></>;
 return <><header><p className="font-mono text-sm text-muted-foreground">{s.reference}</p><h1 className="page-heading">{s.origin.name} → {s.destination.name}</h1></header><article className="rounded-lg border p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{s.cargo} · {s.quantityCases} cases</h2><StatusBadge status={s.status}/></div><dl className="detail-facts"><div><dt>Estimated arrival</dt><dd><EtaText eta={s.eta}/></dd></div><div><dt>Total delay</dt><dd>{s.delayMinutes} min</dd></div><div><dt>Route progress</dt><dd>{Math.round(s.progress*100)}%</dd></div></dl></article><div className="overflow-hidden rounded-lg border"><TrackingMap items={[s]} route/></div><section className="rounded-lg border p-5"><h2 className="font-semibold">Tracking history</h2>{history.data?<ol>{history.data.map(e=><li className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm last:border-0" key={e.id}><span>{e.message}</span><EtaText eta={e.createdAt}/></li>)}</ol>:<DataState {...history}/>}</section></>
}