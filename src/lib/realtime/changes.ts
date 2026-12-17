import { subscribe as subscribeInventory } from "@/lib/inventory/fixture-store";
import { subscribe as subscribeShipments } from "@/lib/shipments/fixture-store";
import { liveShipmentData, SHIPMENT_CHANGED } from "@/lib/shipments/mode";
import { createClient } from "@/lib/supabase/client";

let channelNumber = 0;

export function subscribeToChanges(listener: () => void): () => void {
  const offShipments = subscribeShipments(listener);
  const offInventory = subscribeInventory(listener);
  const unsubscribeFixtures = () => {
    offShipments();
    offInventory();
  };
  if (!liveShipmentData) return unsubscribeFixtures;

  const client = createClient();
  const channel = client.channel("shipment-updates-" + ++channelNumber)
    .on("postgres_changes", { event: "*", schema: "public", table: "shipments" }, listener)
    .on("postgres_changes", { event: "*", schema: "public", table: "shipment_events" }, listener)
    .subscribe(status => { if (status === "SUBSCRIBED") listener(); });
  window.addEventListener(SHIPMENT_CHANGED, listener);
  // Recover missed updates on focus or interrupted realtime connections.
  window.addEventListener("focus", listener);
  return () => {
    unsubscribeFixtures();
    window.removeEventListener(SHIPMENT_CHANGED, listener);
    window.removeEventListener("focus", listener);
    void client.removeChannel(channel);
  };
}
