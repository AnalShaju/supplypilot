"use client";
import {TrackingMap} from "@/components/map/tracking-map";
import {useAllShipments} from "@/hooks/shipments";
import {DataState} from "@/components/shared/data-state";
import {StatusBadge,statuses,type Status} from "@/components/shared/status-badge";
export default function Page(){const result=useAllShipments();return <><h1 className="page-heading">Tracking map</h1><div className="flex flex-wrap gap-2">{(Object.keys(statuses) as Status[]).map(s=><StatusBadge key={s} status={s}/>)}</div>{!result.data?<DataState {...result}/>:result.data.length?<div className="overflow-hidden rounded-lg border"><TrackingMap items={result.data}/></div>:<p>Create a shipment to see its location.</p>}</>}