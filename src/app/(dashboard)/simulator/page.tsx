"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {simulator} from "@/lib/shipments/client";
import {Database,StepForward,Timer,RotateCcw} from "lucide-react";
const actions=[{key:"seed",title:"Seed shipments",copy:"Add eight sample shipments across the branch network.",icon:Database},{key:"tick",title:"Run one tick",copy:"Advance active shipments by one simulation step.",icon:StepForward},{key:"delay",title:"Inject delay",copy:"Add a 60-minute delay to an active shipment.",icon:Timer},{key:"reset",title:"Reset simulator",copy:"Delete all shipments and their tracking histories.",icon:RotateCcw}] as const;
export default function Page(){
 const [auto,setAuto]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[failed,setFailed]=useState(false);const lock=useRef(false);
 const run=useCallback(async(key:typeof actions[number]["key"])=>{
  if(lock.current)return;
  if(key==="reset"&&!window.confirm("Delete all shipments and tracking histories?"))return;
  lock.current=true;setBusy(true);setFailed(false);
  try{switch(key){
   case "seed":setMsg("Created "+(await simulator.seed()).created+" shipments.");break;
   case "tick":{const r=await simulator.tick();setMsg(r.updated+" updated · "+r.delayed+" delayed · "+r.delivered+" delivered");break}
   case "delay":{const s=await simulator.delay();setMsg(s.reference+" delayed by 60 min.");break}
   case "reset":{setAuto(false);setMsg("Deleted "+(await simulator.reset()).deleted+" shipments.");break}
  }}catch(e){setFailed(true);setMsg((e as Error).message);setAuto(false)}finally{lock.current=false;setBusy(false)}
 },[]);
 useEffect(()=>{if(!auto)return;const timer=setInterval(()=>void run("tick"),3000);return ()=>clearInterval(timer)},[auto,run]);
 return <><h1 className="page-heading">Shipment simulator</h1><div className="rounded-lg border"><header className="flex items-center justify-between gap-3 border-b p-5"><div><h2 className="font-semibold">Automatic movement</h2><p className="text-sm text-muted-foreground">Run one tick every three seconds while this page is open.</p></div><button className={auto?"pilot-action":"pilot-secondary"} aria-pressed={auto} onClick={()=>setAuto(!auto)}>{auto?"Stop":"Start"} auto-run</button></header>{actions.map(({key,title,copy,icon:Icon})=><div key={key} className="flex flex-wrap items-center gap-4 border-b p-5 last:border-0"><Icon size={20}/><p className="min-w-40 flex-1 text-sm">{copy}</p><button className="pilot-secondary" disabled={busy} onClick={()=>run(key)}>{title}</button></div>)}</div><p role="status" className={failed?"text-destructive":""}>{msg}</p></>
}