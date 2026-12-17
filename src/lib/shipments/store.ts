import {readFile,writeFile,rename,mkdir} from "node:fs/promises";
import path from "node:path";
import {createClient} from "@supabase/supabase-js";
import {empty,seed,type State} from "@/lib/simulator/engine";

const directory=path.join(process.cwd(),".supplypilot");
const file=path.join(directory,"shipments.json");
let queue:Promise<unknown>=Promise.resolve();

async function local<T>(write:boolean,operation:(state:State)=>T){
 let state:State;
 try{state=JSON.parse(await readFile(file,"utf8"))}
 catch(error){
  if((error as NodeJS.ErrnoException).code!=="ENOENT")throw error;
  state=empty();seed(state,12);write=true;
 }
 const result=operation(state);
 if(write){await mkdir(directory,{recursive:true});await writeFile(file+".tmp",JSON.stringify(state));await rename(file+".tmp",file)}
 return result;
}
export async function access<T>(write:boolean,operation:(state:State)=>T):Promise<T>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url&&!key&&!process.env.VERCEL){
  const result=queue.then(()=>local(write,operation));queue=result.catch(()=>{});return result;
 }
 if(!url||!key)throw new Error("Configure Supabase on the server");
 const db=createClient(url,key,{auth:{persistSession:false}});
 for(let attempt=0;attempt<5;attempt++){
  const {data,error}=await db.rpc("read_dispatch");if(error)throw error;
  const state:State=data.state;
  const previous=new Map(state.items.map(s=>[s.id,JSON.stringify(s)]));
  const oldEvents=new Set(state.events.map(e=>e.id));
  const result=operation(state);if(!write)return result;
  const kept=new Set(state.items.map(s=>s.id));
  const commit=await db.rpc("commit_dispatch",{expected:data.version,next_sequence:state.sequence,removed:[...previous.keys()].filter(id=>!kept.has(id)),changed:state.items.filter(s=>previous.get(s.id)!==JSON.stringify(s)),added:state.events.filter(e=>!oldEvents.has(e.id))});
  if(commit.error)throw commit.error;
  if(commit.data)return result;
 }
 throw new Error("Concurrent update; retry");
}