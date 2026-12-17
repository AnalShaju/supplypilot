import {Skeleton} from "@/components/ui/skeleton";
export function DataState({error,refetch}:{error:string|null;refetch:()=>void}){
 if(!error)return <div aria-label="Loading shipments" role="status"><Skeleton className="h-28 w-full"/></div>;
 return <div className="rounded-lg border p-5" role="alert"><p>{error}</p><button className="pilot-secondary mt-3" onClick={refetch}>Try again</button></div>
}