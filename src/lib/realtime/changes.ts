import { subscribe as subscribeInventory } from "@/lib/inventory/fixture-store";
import { subscribe as subscribeShipments } from "@/lib/shipments/fixture-store";

/**
 * Calls `listener` whenever shipments, shipment events or inventory data change.
 * Returns an unsubscribe function. B5 and B14 replace the body with Supabase Realtime channels
 * (tables `shipments`, `shipment_events`, `inventory_levels`, `daily_consumption`,
 * `restock_approvals`, `forecast_events`); callers stay the same.
 * Importing the inventory store here also guarantees it observes shipment changes whenever any hook is used.
 */
export function subscribeToChanges(listener: () => void): () => void {
  const offShipments = subscribeShipments(listener);
  const offInventory = subscribeInventory(listener);
  return () => {
    offShipments();
    offInventory();
  };
}
