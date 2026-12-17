import * as store from "@/lib/shipments/fixture-store";
import { ApiClientError } from "@/lib/shipments/errors";
import { liveShipmentData, SHIPMENT_CHANGED } from "@/lib/shipments/mode";
import type {
  ApiError, CreateShipmentInput, ListMeta, ResetResult, SeedResult,
  Shipment, ShipmentEvent, ShipmentListQuery, ShipmentStats, TickResult,
} from "@/types/shipment";

export { ApiClientError };

type ApiResult<T> = { data: T; meta?: ListMeta };

async function request<T>(path: string, body?: object): Promise<ApiResult<T>> {
  const response = await fetch("/api/" + path, {
    cache: "no-store",
    ...(body === undefined ? {} : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const result = await response.json() as ApiResult<T> | ApiError;
  if ("error" in result) throw ApiClientError.fromBody(result);
  if (!response.ok) throw new ApiClientError("INTERNAL", "The shipment service is unavailable. Try again.");
  if (body !== undefined) window.dispatchEvent(new Event(SHIPMENT_CHANGED));
  return result;
}

export async function listShipments(query?: ShipmentListQuery): Promise<{ items: Shipment[]; meta: ListMeta }> {
  if (!liveShipmentData) return store.listShipments(query);
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const { data, meta } = await request<Shipment[]>("shipments?" + params);
  if (!meta) throw new ApiClientError("INTERNAL", "The shipment list response is incomplete. Try again.");
  return { items: data, meta };
}

export async function getShipment(id: string): Promise<Shipment | null> {
  if (!liveShipmentData) return store.getShipment(id);
  try {
    return (await request<Shipment>("shipments/" + encodeURIComponent(id))).data;
  } catch (error) {
    if (error instanceof ApiClientError && error.code === "NOT_FOUND") return null;
    throw error;
  }
}

export async function getShipmentEvents(id: string): Promise<ShipmentEvent[]> {
  if (liveShipmentData) return (await request<ShipmentEvent[]>("shipments/" + encodeURIComponent(id) + "/events")).data;
  const events = store.getEvents(id);
  if (!events) throw new ApiClientError("NOT_FOUND", "Shipment not found");
  return events;
}

export async function getShipmentStats(): Promise<ShipmentStats> {
  return liveShipmentData ? (await request<ShipmentStats>("stats")).data : store.getStats();
}

export async function createShipment(input: CreateShipmentInput): Promise<Shipment> {
  return liveShipmentData ? (await request<Shipment>("shipments", input)).data : store.createShipment(input);
}

export const simulator = {
  seed: async (count?: number): Promise<SeedResult> =>
    liveShipmentData ? (await request<SeedResult>("simulator/seed", { count })).data : store.seed(count),
  tick: async (): Promise<TickResult> =>
    liveShipmentData ? (await request<TickResult>("simulator/tick", {})).data : store.tick(),
  delay: async (opts?: { shipmentId?: string; minutes?: number }): Promise<Shipment> =>
    liveShipmentData ? (await request<Shipment>("simulator/delay", opts ?? {})).data : store.delay(opts),
  reset: async (): Promise<ResetResult> =>
    liveShipmentData ? (await request<ResetResult>("simulator/reset", {})).data : store.reset(),
};
