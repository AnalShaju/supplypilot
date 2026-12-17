"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function DataState({ error, refetch }: { error: Error | null; refetch: () => void | Promise<void> }) {
  if (!error) {
    return <div role="status" aria-label="Loading shipments" className="space-y-3">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>;
  }

  return <div role="alert" className="space-y-3 rounded-lg border p-5">
    <p className="font-medium">Could not load shipments</p>
    <p className="text-sm text-muted-foreground">{error.message}</p>
    <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
  </div>;
}
