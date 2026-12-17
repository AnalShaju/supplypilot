/**
 * Data-access layer used by the hooks and by the frontends' write actions.
 * Today it is backed by the in-memory fixture store. B6 swaps the bodies for
 * real fetch calls to /api/*; the exported signatures do not change.
 * Failures throw ApiClientError (extends Error; has `code` and optional `fields`).
 */
import * as store from "@/lib/shipments/fixture-store";
import type {
  CreateShipmentInput,
  ListMeta,
  ResetResult,
  SeedResult,
  Shipment,
  ShipmentEvent,
  ShipmentListQuery,
  ShipmentStats,
  TickResult,
} from "@/types/shipment";

import { ApiClientError } from "@/lib/shipments/errors";

export { ApiClientError };

// ---- reads (used by hooks) -------------------------------------------------
export const listShipments = async (
  query?: ShipmentListQuery,
): Promise<{ items: Shipment[]; meta: ListMeta }> => store.listShipments(query);

export const getShipment = async (id: string): Promise<Shipment | null> =>
  store.getShipment(id);

export const getShipmentEvents = async (id: string): Promise<ShipmentEvent[]> => {
  const events = store.getEvents(id);
  if (!events) throw new ApiClientError("NOT_FOUND", "Shipment not found");
  return events;
};

export const getShipmentStats = async (): Promise<ShipmentStats> => store.getStats();

// ---- writes (used by pages) ------------------------------------------------
export const createShipment = async (input: CreateShipmentInput): Promise<Shipment> =>
  store.createShipment(input);

export const simulator = {
  seed: async (count?: number): Promise<SeedResult> => store.seed(count),
  tick: async (): Promise<TickResult> => store.tick(),
  delay: async (opts?: { shipmentId?: string; minutes?: number }): Promise<Shipment> =>
    store.delay(opts),
  reset: async (): Promise<ResetResult> => store.reset(),
};
