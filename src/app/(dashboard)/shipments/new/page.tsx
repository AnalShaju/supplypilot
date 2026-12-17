"use client";
import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {toast} from "sonner";
import {branches} from "@/lib/simulator/demo-data";
import {createSchema} from "@/lib/shipments/schemas";
import {createShipment} from "@/lib/shipments/client";
export default function Page(){
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false);const router=useRouter();
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const fields=new FormData(e.currentTarget);
  const result=createSchema.safeParse({cargo:fields.get("cargo"),quantityCases:Number(fields.get("quantityCases")),origin:branches.find(b=>b.name===fields.get("origin")),destination:branches.find(b=>b.name===fields.get("destination"))});
  if(!result.success){setErrors(Object.fromEntries(result.error.issues.map(i=>[String(i.path[0]),i.message])));return}
  setBusy(true);setErrors({});
  try{const s=await createShipment(result.data);toast.success("Shipment created");router.push("/shipments/"+s.id)}catch(e){setErrors({form:(e as Error).message});setBusy(false)}
 }
 return <><h1 className="page-heading">New shipment</h1><form className="shipment-form" onSubmit={submit} noValidate>
 <label>Cargo<input name="cargo" placeholder="e.g. Copy paper, A4" maxLength={80}/><small>{errors.cargo}</small></label>
 <label>Quantity (cases)<input name="quantityCases" type="number" defaultValue="1" min="1" max="10000"/><small>{errors.quantityCases}</small></label>
 {(["origin","destination"] as const).map((field,i)=><label key={field}>{i?"Destination":"Origin"}<select name={field} defaultValue={branches[i].name}>{branches.map(b=><option key={b.name}>{b.name}</option>)}</select><small>{errors[field]}</small></label>)}
 <p role="alert">{errors.form}</p><div className="flex gap-2"><button className="pilot-action" disabled={busy}>{busy?"Creating…":"Create shipment"}</button><Link href="/shipments" className="pilot-secondary">Cancel</Link></div></form></>
}