import {z} from "zod";
import {access} from "@/lib/shipments/store";
import {create,delay,seed,tick,stats,type State} from "@/lib/simulator/engine";
import {createSchema,querySchema,seedSchema,delaySchema} from "@/lib/shipments/schemas";
import type {ErrorCode} from "@/types/shipment";

class Failure extends Error {constructor(public code:ErrorCode,public status:number,message:string){super(message)}}
const missing=()=>new Failure("NOT_FOUND",404,"Shipment or endpoint not found");
function find(state:State,id:string){const s=state.items.find(s=>s.id===id);if(!s)throw missing();return s}
type Context={params:Promise<{route:string[]}>};
async function handle(req:Request,ctx:Context){
 try{
  const {route}=await ctx.params;
  const [group,id,extra]=route;
  if(req.method==="GET"){
   const response=await access(false,state=>{
    if(route.length===1&&group==="stats")return {data:stats(state.items)};
    if(group!=="shipments")throw missing();
    if(id){const s=find(state,id);if(route.length===2)return {data:s};if(extra==="events"&&route.length===3)return {data:state.events.filter(e=>e.shipmentId===id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))};throw missing()}
    const q=querySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
    const rows=state.items.filter(s=>(!q.status||q.status.includes(s.status))&&[s.reference,s.origin.name,s.destination.name].some(v=>v.toLowerCase().includes(q.search.trim().toLowerCase()))).sort((a,b)=>a[q.sort].localeCompare(b[q.sort])*(q.order==="asc"?1:-1));
    return {data:rows.slice((q.page-1)*q.pageSize,q.page*q.pageSize),meta:{total:rows.length,page:q.page,pageSize:q.pageSize}};
   });
   return Response.json(response,{headers:{"Cache-Control":"no-store"}});
  }
  const raw=await req.text(),body=raw?JSON.parse(raw):{};
  const data=await access(true,state=>{
   if(group==="shipments"&&!id)return create(state,createSchema.parse(body));
   if(group!=="simulator"||route.length!==2)throw missing();
   if(id==="seed")return seed(state,seedSchema.parse(body).count);
   if(id==="tick")return tick(state);
   if(id==="reset"){const deleted=state.items.length;state.items=[];state.events=[];return {deleted}}
   if(id==="delay"){const options=delaySchema.parse(body),active=state.items.filter(s=>s.status!=="delivered");const s=options.shipmentId?find(state,options.shipmentId):active[Math.floor(Math.random()*active.length)];
    if(!s||s.status==="delivered")throw new Failure("CONFLICT",409,"Choose an active shipment to delay");return delay(state,s,options.minutes)}
   throw missing();
  });
  return Response.json({data},{status:group==="shipments"||id==="seed"?201:200});
 }catch(e){
  if(e instanceof z.ZodError||e instanceof SyntaxError)return Response.json({error:{code:"VALIDATION_ERROR",message:"Check the request fields",fields:e instanceof z.ZodError?Object.fromEntries(e.issues.map(i=>[i.path.join("."),i.message])):{body:"Enter valid JSON"}}},{status:400});
  const fail=e instanceof Failure?e:new Failure("INTERNAL",500,"Shipment storage is unavailable. Check the server configuration.");
  return Response.json({error:{code:fail.code,message:fail.message}},{status:fail.status});
 }
}
export {handle as GET,handle as POST};