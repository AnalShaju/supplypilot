import { subscribe } from "@/lib/shipments/fixture-store";

/**
 * Calls `listener` whenever shipments or shipment events change.
 * Returns an unsubscribe function. B5 replaces the body with a Supabase
 * Realtime channel (tables `shipments` and `shipment_events`); callers stay the same.
 */
export function subscribeToChanges(listener: () => void): () => void {
  return subscribe(listener);
}
