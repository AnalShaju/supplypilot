import { randomUUID } from "node:crypto";
import type {Shipment,ShipmentEvent,ShipmentEventType,CreateShipmentInput,GeoPoint,ShipmentStats} from "@/types/shipment";
import {branches} from "./demo-data";

export interface State {items:Shipment[];events:ShipmentEvent[];sequence:number}
export const empty=():State=>({items:[],events:[],sequence:1000});
function eta(s:Shipment,now:number){
 const rad=Math.PI/180,a=s.currentLocation,b=s.destination;
 const arc=Math.sin((a.lat-b.lat)*rad/2)**2 + Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
 const km=12742*Math.asin(Math.sqrt(Math.min(1,arc)));
 return new Date(now+(km/65*60+s.delayMinutes)*60000).toISOString();
}
function record(state:State,s:Shipment,type:ShipmentEventType,message:string,now=Date.now()){
 s.updatedAt=new Date(now).toISOString();
 s.eta=s.deliveredAt??eta(s,now);
 state.events.unshift({id:randomUUID(),shipmentId:s.id,type,status:s.status,location:{...s.currentLocation},message,createdAt:s.updatedAt});
}
export function create(state:State,input:CreateShipmentInput,now=Date.now()){
 const time=new Date(now).toISOString();
 const s:Shipment={...input,id:randomUUID(),reference:"DM-"+(++state.sequence),status:"pending",progress:0,delayMinutes:0,currentLocation:{...input.origin},createdAt:time,updatedAt:time,eta:time,deliveredAt:null};
 state.items.push(s);record(state,s,"created","Shipment registered in "+s.origin.name,now);return s;
}
export function delay(state:State,s:Shipment,minutes:number,now=Date.now()){
 s.delayMinutes+=minutes;s.status="delayed";record(state,s,"delayed","Delayed "+minutes+" min due to traffic",now);return s;
}
function move(state:State,s:Shipment,step:number,now:number){
 s.progress=Math.min(1,s.progress+step);
 const location=(axis:keyof GeoPoint)=>s.origin[axis]+(s.destination[axis]-s.origin[axis])*s.progress;
 s.currentLocation={lat:location("lat"),lng:location("lng")};
 if(s.progress===1){s.status="delivered";s.deliveredAt=new Date(now).toISOString();record(state,s,"delivered","Delivered to "+s.destination.name,now)}
 else record(state,s,"moved","En route to "+s.destination.name,now);
}
export function tick(state:State){
 let updated=0,delayed=0,delivered=0;
 for(const s of state.items){
  if(s.status==="delivered")continue;
  if(s.status==="pending"||s.status==="delayed"){
   const resumed=s.status==="delayed";s.status="in_transit";record(state,s,resumed?"resumed":"departed",resumed?"Journey resumed":"Departed "+s.origin.name);
  }else if(Math.random()<0.1){delay(state,s,30);delayed++}
  else {move(state,s,0.12+Math.random()*0.18,Date.now());if(s.progress===1)delivered++}
  updated++;
 }
 return {updated,delayed,delivered};
}
export function seed(state:State,count:number){
 for(let i=0;i<count;i++){
  const idx=state.sequence-1000,origin=branches[idx%7],destination=branches[(idx+1+idx%5)%7];
  const now=Date.now()-(i%7)*86400000-7200000;
  const s=create(state,{cargo:["Copy paper, A4","Cardstock, ivory","Multipurpose paper","Legal pads"][i%4],quantityCases:12+i*4,origin,destination},now);
  if(i%5!==4){
   s.status="in_transit";record(state,s,"departed","Departed "+origin.name,now+1800000);
   move(state,s,i%3===1?1:0.25+i%4/8,now+3600000);
   if(i%5===2&&s.progress<1)delay(state,s,45,now+4500000);
   if(s.progress<1)s.eta=eta(s,Date.now());
  }
 }
 return {created:count};
}
export function stats(items:Shipment[]):ShipmentStats {
 const byStatus={pending:0,in_transit:0,delayed:0,delivered:0};
 for(const s of items)byStatus[s.status]++;
 const delivered=items.filter(s=>s.status==="delivered");
 return {total:items.length,active:items.length-delivered.length,byStatus,onTimeRate:delivered.length?delivered.filter(s=>!s.delayMinutes).length/delivered.length:null,avgDelayMinutes:items.reduce((sum,s)=>sum+s.delayMinutes,0)/(items.length||1),
 last7Days:Array.from({length:7},(_,i)=>{const date=new Date(Date.now()-(6-i)*86400000).toISOString().slice(0,10);return {date,created:items.filter(s=>s.createdAt.startsWith(date)).length,delivered:items.filter(s=>s.deliveredAt?.startsWith(date)).length}})};
}