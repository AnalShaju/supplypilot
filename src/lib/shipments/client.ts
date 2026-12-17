/**
 * Data-access layer used by the hooks and by the frontends' write actions.
 * Calls the real API (/api/*); with NEXT_PUBLIC_DATA_SOURCE=fixtures it uses the in-memory
 * fixture store instead. The exported signatures are the same in both modes.
 * Failures throw ApiClientError (extends Error; has `code` and optional `fields`).
 */
import { apiRequest, toQuery } from "@/lib/api/fetcher";
import { USE_FIXTURES } from "@/lib/data-source";
import * as store from "@/lib/shipments/fixture-store";
import { SHIPMENT_CHANGED } from "@/lib/shipments/mode";
import { simulatorHeaders } from "@/lib/simulator/access";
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
  query: ShipmentListQuery = {},
): Promise<{ items: Shipment[]; meta: ListMeta }> => {
  if (USE_FIXTURES) return store.listShipments(query);
  const { data, meta } = await apiRequest<Shipment[]>(
    `/api/shipments${toQuery({
      search: query.search?.trim(),
      status: query.status,
      sort: query.sort,
      order: query.order,
      page: query.page,
      pageSize: query.pageSize,
    })}`,
  );
  return {
    items: data,
    meta: meta ?? { total: data.length, page: query.page ?? 1, pageSize: query.pageSize ?? 20 },
  };
};

export const getShipment = async (id: string): Promise<Shipment | null> => {
  if (USE_FIXTURES) return store.getShipment(id);
  try {
    return (await apiRequest<Shipment>(`/api/shipments/${encodeURIComponent(id)}`)).data;
  } catch (error) {
    if (error instanceof ApiClientError && error.code === "NOT_FOUND") return null;
    throw error;
  }
};

export const getShipmentEvents = async (id: string): Promise<ShipmentEvent[]> => {
  if (USE_FIXTURES) {
    const events = store.getEvents(id);
    if (!events) throw new ApiClientError("NOT_FOUND", "Shipment not found");
    return events;
  }
  return (await apiRequest<ShipmentEvent[]>(`/api/shipments/${encodeURIComponent(id)}/events`)).data;
};

export const getShipmentStats = async (): Promise<ShipmentStats> =>
  USE_FIXTURES ? store.getStats() : (await apiRequest<ShipmentStats>("/api/stats")).data;

// ---- writes (used by pages) ------------------------------------------------
// After a successful write, tell open screens to refetch right away (Realtime follows shortly).
const changed = <T,>(value: T): T => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SHIPMENT_CHANGED));
  return value;
};

export const createShipment = async (input: CreateShipmentInput): Promise<Shipment> =>
  USE_FIXTURES
    ? store.createShipment(input)
    : changed((await apiRequest<Shipment>("/api/shipments", { method: "POST", body: input })).data);

const simulate = async <T>(path: string, body?: unknown): Promise<T> =>
  changed((await apiRequest<T>(path, { method: "POST", body, headers: simulatorHeaders() })).data);

export const simulator = {
  seed: async (count?: number): Promise<SeedResult> =>
    USE_FIXTURES ? store.seed(count) : simulate("/api/simulator/seed", count === undefined ? undefined : { count }),
  tick: async (): Promise<TickResult> =>
    USE_FIXTURES ? store.tick() : simulate("/api/simulator/tick"),
  delay: async (opts?: { shipmentId?: string; minutes?: number }): Promise<Shipment> =>
    USE_FIXTURES ? store.delay(opts) : simulate("/api/simulator/delay", opts),
  reset: async (): Promise<ResetResult> =>
    USE_FIXTURES ? store.reset() : simulate("/api/simulator/reset"),
};
