import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() { return <div role="status"><span className="sr-only">Loading shipments</span><Skeleton className="mb-4 h-8 w-44"/><Skeleton className="h-52 w-full"/></div>; }
