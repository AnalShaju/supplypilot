"use client";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge, statuses, type Status } from "@/components/shared/status-badge";
import { EtaText } from "@/components/shared/eta-text";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
type Row = {id:string;reference:string;status:Status;origin:{name:string};destination:{name:string};eta:string;createdAt:string};
export function ShipmentList({items}:{items:Row[]|null}) {
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("");
  const [sort,setSort]=useState("newest");
  const [page,setPage]=useState(1);
  const rows=(items??[]).filter(row=>(!status||status===row.status)&&[row.reference,row.origin.name,row.destination.name].some(value=>value.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b)=>sort==="eta"?Date.parse(a.eta)-Date.parse(b.eta):Date.parse(b.createdAt)-Date.parse(a.createdAt));
  const pages=Math.max(1,Math.ceil(rows.length/20));
  const current=Math.min(page,pages);
  return <><div className="flex flex-wrap gap-2"><Input className="max-w-sm" aria-label="Search shipments" placeholder="Search reference or city" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/><select className="rounded-md border px-2 text-sm" aria-label="Filter by status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="">All statuses</option>{Object.entries(statuses).map(([key,s])=><option key={key} value={key}>{s.label}</option>)}</select><select className="rounded-md border px-2 text-sm" aria-label="Sort shipments" value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="newest">Newest first</option><option value="eta">Earliest ETA</option></select></div>{!items?<EmptyState title="Shipment list unavailable">Check back once the shipment data connection is ready.</EmptyState>:!rows.length?<EmptyState title="No matching shipments">Adjust your filters or create a shipment.</EmptyState>:<><div className="overflow-x-auto rounded-lg border"><table className="w-full text-left text-sm"><thead className="bg-muted"><tr>{["Reference","Status","Origin","Destination","ETA"].map(label=><th className="p-3" key={label}>{label}</th>)}</tr></thead><tbody>{rows.slice((current-1)*20,current*20).map(row=><tr className="border-t" key={row.id}><td className="p-3"><Link className="font-mono underline" href={`/shipments/${row.id}`}>{row.reference}</Link></td><td className="p-3"><StatusBadge status={row.status}/></td><td className="p-3">{row.origin.name}</td><td className="p-3">{row.destination.name}</td><td className="p-3"><EtaText eta={row.eta}/></td></tr>)}</tbody></table></div><div className="flex items-center gap-3 text-sm"><Button variant="outline" disabled={current===1} onClick={()=>setPage(current-1)}>Previous</Button>Page {current} of {pages}<Button variant="outline" disabled={current===pages} onClick={()=>setPage(current+1)}>Next</Button></div></>}</>;
}
