"use client";
import {useState} from "react";
import {Route,Package,ChartNoAxesCombined,PanelLeft,ArrowRight,Layers2,Truck,Clock3} from "lucide-react";
import {StatusBadge,type Status} from "@/components/shared/status-badge";
import {ActivityChart} from "@/components/dashboard/activity-chart";
import {RouteDrawing} from "./route-drawing";
const tabs=[{label:"Route tracking",icon:Route},{label:"Shipment visibility",icon:Package},{label:"Analytics",icon:ChartNoAxesCombined}];
const days=[4,6,3,7,5,8,6].map((created,i)=>({date:"2026-12-"+(11+i),created,delivered:[2,3,4,5,4,6,5][i]}));
const shipments=[["DM-1001","Scranton","Utica","in_transit"],["DM-1002","Albany","Stamford","delivered"],["DM-1003","Nashua","Buffalo","delayed"]];
export function ProductPreview(){
 const [tab,setTab]=useState(0);
 return <section aria-label="Product preview" id="preview" className="preview-stage">
 <div className="preview-tabs">{tabs.map(({label,icon:Icon},i)=><button key={label} aria-pressed={i===tab} onClick={()=>setTab(i)}><Icon size={16}/>{label}</button>)}</div>
 <div className="demo-frame"><div className="demo-window"><header className="demo-chrome"><div className="window-dots" aria-hidden><i/><i/><i/></div><span><PanelLeft size={14}/> Workspace <b>/</b> {tabs[tab].label}</span><small>Sample data</small></header>
 <div className="demo-body"><aside className="demo-rail"><Layers2 size={21}/>{tabs.map(({icon:Icon,label},i)=><button key={label} aria-label={label} aria-pressed={i===tab} onClick={()=>setTab(i)}><Icon size={17}/></button>)}</aside>
 <div className="demo-content"><header><div><p>Dunder Mifflin</p><h2>{["Shipment overview","Branch shipments","Shipment analytics"][tab]}</h2></div><span className="sample-date"><Clock3 size={13}/> Dec 11 – 17</span></header>
 {tab===0?<div className="tracking-grid"><article className="sample-card"><div className="sample-heading"><span><Route size={16}/> Active route</span><StatusBadge status="in_transit"/></div><RouteDrawing/><div className="route-foot"><b>Scranton <ArrowRight size={14}/> Utica</b><span>DM-1001</span></div></article><article className="sample-card"><div className="sample-heading"><span><Truck size={16}/> Shipment activity</span></div><div className="timeline-sample">{[["In transit","En route to Utica","10:42"],["Departed branch","Scranton distribution center","09:15"],["Shipment created","48 cases · Copy paper, A4","08:30"]].map(([label,sub,time])=><div key={label}><i/><section><b>{label}</b><p>{sub}</p></section><time>{time}</time></div>)}</div></article></div>:tab===1?<div className="sample-card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{["Reference","Origin","Destination","Status"].map(s=><th key={s} className="p-3">{s}</th>)}</tr></thead><tbody>{shipments.map(([id,o,d,s])=><tr key={id} className="border-t"><td className="p-3 font-mono">{id}</td><td>{o}</td><td>{d}</td><td><StatusBadge status={s as Status}/></td></tr>)}</tbody></table></div>:<ActivityChart days={days}/>}
 </div></div></div></div></section>;
}
