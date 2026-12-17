import type {Shipment,ShipmentListQuery,ListMeta,CreateShipmentInput} from "@/types/shipment";
export async function request<T>(path:string,body?:unknown):Promise<{data:T;meta?:ListMeta}>{
 const res=await fetch("/api/"+path,body===undefined?{cache:"no-store"}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const json=await res.json();
 if(!res.ok)throw new Error(json.error?.message??"Request failed");
 if(body!==undefined)window.dispatchEvent(new Event("dispatch-change"));
 return json;
}
export async function list(query:ShipmentListQuery={}){
 const search=new URLSearchParams();for(const [key,value] of Object.entries(query))if(value!==undefined)search.set(key,String(value));
 const {data,meta}=await request<Shipment[]>("shipments?"+search);
 return {items:data,meta:meta!};
}
export async function allShipments(){
 const first=await list({pageSize:100});const rows=[...first.items];
 for(let page=2;page<=Math.ceil(first.meta.total/100);page++)rows.push(...(await list({page,pageSize:100})).items);
 return rows;
}
export const createShipment=async(input:CreateShipmentInput)=>(await request<Shipment>("shipments",input)).data;
export const simulator={
 seed:async(count=8)=>(await request<{created:number}>("simulator/seed",{count})).data,
 tick:async()=>(await request<{updated:number;delayed:number;delivered:number}>("simulator/tick",{})).data,
 delay:async(opts:{shipmentId?:string;minutes?:number}={})=>(await request<Shipment>("simulator/delay",opts)).data,
 reset:async()=>(await request<{deleted:number}>("simulator/reset",{})).data
};