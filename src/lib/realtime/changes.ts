import type { SupabaseClient } from "@supabase/supabase-js";
import { USE_FIXTURES } from "@/lib/data-source";
import { subscribe as subscribeInventory } from "@/lib/inventory/fixture-store";
import { subscribe as subscribeShipments } from "@/lib/shipments/fixture-store";
import { SHIPMENT_CHANGED } from "@/lib/shipments/mode";
import { createClient } from "@/lib/supabase/client";

/**
 * Calls `listener` whenever shipments, shipment events or inventory data change, so open
 * screens refetch. Returns an unsubscribe function.
 *
 * Real mode: one shared Supabase Realtime channel listens to every table below; all hooks
 * share it and it closes when the last one unsubscribes. Two extra triggers keep screens right
 * when an event is missed:
 *  - a notification right after the channel connects (and reconnects), because changes that
 *    happen during the subscription handshake are not delivered;
 *  - a slow heartbeat, in case the connection drops silently.
 * Fixture mode (NEXT_PUBLIC_DATA_SOURCE=fixtures): the in-memory stores notify directly.
 * Importing the inventory store here also guarantees it observes shipment changes.
 */
const TABLES = [
  "shipments",
  "shipment_events",
  "inventory_levels",
  "daily_consumption",
  "restock_approvals",
  "forecast_events",
] as const;
const HEARTBEAT_MS = 30_000;

const listeners = new Set<() => void>();
let supabase: SupabaseClient | null = null;
let channel: ReturnType<SupabaseClient["channel"]> | null = null;
let heartbeat: ReturnType<typeof setInterval> | undefined;
let channelCount = 0;

const notify = () => listeners.forEach((l) => l());

function open() {
  heartbeat = setInterval(notify, HEARTBEAT_MS);
  // Writes made in this tab and returning to the tab both refetch immediately.
  window.addEventListener(SHIPMENT_CHANGED, notify);
  window.addEventListener("focus", notify);
  try {
    supabase = createClient();
    const next = supabase.channel(`supplypilot-changes-${++channelCount}`);
    for (const table of TABLES) {
      next.on("postgres_changes", { event: "*", schema: "public", table }, notify);
    }
    next.subscribe((status) => {
      if (status === "SUBSCRIBED") notify();
    });
    channel = next;
  } catch (error) {
    // Missing env or a blocked socket: the heartbeat still keeps screens fresh.
    console.warn("[realtime] live updates unavailable:", error instanceof Error ? error.message : error);
  }
}

function close() {
  window.removeEventListener(SHIPMENT_CHANGED, notify);
  window.removeEventListener("focus", notify);
  clearInterval(heartbeat);
  heartbeat = undefined;
  if (supabase && channel) void supabase.removeChannel(channel);
  supabase = null;
  channel = null;
}

export function subscribeToChanges(listener: () => void): () => void {
  if (USE_FIXTURES) {
    const offShipments = subscribeShipments(listener);
    const offInventory = subscribeInventory(listener);
    return () => {
      offShipments();
      offInventory();
    };
  }

  listeners.add(listener);
  if (listeners.size === 1) open();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) close();
  };
}
