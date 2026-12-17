"use client";
import {useCallback,useEffect,useState} from "react";
import {allShipments,list,request} from "@/lib/shipments/client";
import {createClient} from "@/lib/supabase/client";
import type {Shipment,ShipmentEvent,ShipmentListQuery,ShipmentStats} from "@/types/shipment";
function useLive<T>(load:()=>Promise<T>){
 const [state,set]=useState<{data:T|null;error:string|null;isLoading:boolean}>({data:null,error:null,isLoading:true});
 const [revision,refresh]=useState(0);
 useEffect(()=>{
  let current=true,serial=0;
  async function read(){const ticket=++serial;try{const data=await load();if(current&&serial===ticket)set({data,error:null,isLoading:false})}catch(e){if(current&&serial===ticket)set({data:null,error:(e as Error).message,isLoading:false})}}
  void read();const timer=setInterval(read,3000);
  window.addEventListener("dispatch-change",read);
  const db=process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?createClient():null;
  const channel=db?.channel("tracking-"+crypto.randomUUID()).on("postgres_changes",{event:"*",schema:"public",table:"shipments"},read).on("postgres_changes",{event:"*",schema:"public",table:"shipment_events"},read).subscribe();
  return ()=>{current=false;clearInterval(timer);window.removeEventListener("dispatch-change",read);if(channel)void db?.removeChannel(channel)};
 },[load,revision]);
 return {...state,refetch:()=>refresh(r=>r+1)};
}
const getStats=async()=>(await request<ShipmentStats>("stats")).data;
export const useShipmentStats=()=>useLive(getStats);
export const useAllShipments=()=>useLive(allShipments);
export function useShipments(query:ShipmentListQuery={}){const key=JSON.stringify(query);return useLive(useCallback(()=>list(JSON.parse(key)),[key]))}
export function useShipment(id:string){return useLive(useCallback(async()=>(await request<Shipment>("shipments/"+encodeURIComponent(id))).data,[id]))}
export function useShipmentEvents(id:string){return useLive(useCallback(async()=>(await request<ShipmentEvent[]>("shipments/"+encodeURIComponent(id)+"/events")).data,[id]))}