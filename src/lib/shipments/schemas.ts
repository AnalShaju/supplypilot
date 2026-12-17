import {z} from "zod";
const place=z.object({name:z.string().trim().min(1),lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180)});
export const createSchema=z.object({cargo:z.string().trim().min(1,"Enter a cargo description").max(80),quantityCases:z.number().int().min(1).max(10000),origin:place,destination:place}).refine(s=>s.origin.lat!==s.destination.lat||s.origin.lng!==s.destination.lng,{path:["destination"],message:"Choose a different destination"});
const status=z.enum(["pending","in_transit","delayed","delivered"]);
export const querySchema=z.object({page:z.coerce.number().int().positive().default(1),pageSize:z.coerce.number().int().min(1).max(100).default(20),sort:z.enum(["createdAt","eta"]).default("createdAt"),order:z.enum(["desc","asc"]).default("desc"),search:z.string().default(""),status:z.string().transform(s=>s.split(",")).pipe(z.array(status)).optional()});
export const seedSchema=z.object({count:z.number().int().min(1).max(20).default(8)});
export const delaySchema=z.object({shipmentId:z.uuid().optional(),minutes:z.number().int().min(15).max(480).default(60)});