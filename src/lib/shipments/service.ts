/**
 * SERVER ONLY. Shipment reads and creation against Supabase. Route handlers call
 * this; later tasks (simulator B4, restock approval B11) reuse createShipment so
 * every shipment is created the same way. Failures throw ApiClientError.
 */
import { createAdminClient, createReadClient } from "@/lib/supabase/admin";
import { computeEta } from "@/lib/shipments/eta";
import {
  rowToEvent,
  rowToShipment,
  type ShipmentEventRow,
  type ShipmentRow,
} from "@/lib/shipments/db";
import { ApiClientError } from "@/lib/shipments/errors";
import {
  createShipmentInputSchema,
  shipmentListQuerySchema,
  zodIssuesToFields,
} from "@/lib/shipments/schemas";
import { computeStats, type StatsInput } from "@/lib/shipments/stats";
import type {
  CreateShipmentInput,
  ListMeta,
  Shipment,
  ShipmentEvent,
  ShipmentListQuery,
  ShipmentStats,
} from "@/types/shipment";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

/** Logs the real Supabase message on the server and hides it from the client. */
export function dbError(action: string, error: { message: string; code?: string }): never {
  // Upstream errors can be whole HTML pages (e.g. a WAF block): keep the log short.
  console.error(`[shipments] ${action} failed:`, error.code ?? "", error.message.slice(0, 200));
  throw new ApiClientError("INTERNAL", "Something went wrong. Try again.");
}

/**
 * Makes a search term safe inside a PostgREST `or(...)` filter. Removes the
 * characters that carry meaning there (comma, parentheses, quotes, backslash)
 * and the LIKE wildcards, so user text is always matched literally.
 */
export function sanitizeSearch(term: string): string {
  return term.replace(/[,()"'\\*%_]/g, " ").replace(/\s+/g, " ").trim();
}

// ---- reads -----------------------------------------------------------------

export async function listShipments(
  query: ShipmentListQuery | Record<string, unknown> = {},
): Promise<{ items: Shipment[]; meta: ListMeta }> {
  const parsed = shipmentListQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Invalid query", zodIssuesToFields(parsed.error));
  }
  const { search, status, sort, order, page, pageSize } = parsed.data;

  const term = search ? sanitizeSearch(search) : "";
  const db = createReadClient();
  const fetchRange = (lo: number, hi: number) => {
    let q = db.from("shipments").select("*", { count: "exact" });
    if (status?.length) q = q.in("status", status);
    if (term) {
      q = q.or(
        `reference.ilike.%${term}%,origin_name.ilike.%${term}%,destination_name.ilike.%${term}%`,
      );
    }
    // Rows of one bulk insert share a created_at (Postgres now() is per statement), so ties
    // break on the reference: unique, and in creation order while numbers have 4 digits.
    return q
      .order(sort === "eta" ? "eta" : "created_at", { ascending: order === "asc" })
      .order("reference", { ascending: order === "asc" })
      .range(lo, hi);
  };

  const from = (page - 1) * pageSize;
  let { data, error, count } = await fetchRange(from, from + pageSize - 1);
  if (error?.code === "PGRST103") {
    // Page past the end: answer with an empty page and the real total, like the fixtures do.
    ({ count } = await fetchRange(0, 0));
    data = [];
    error = null;
  }
  if (error) dbError("list", error);

  return {
    items: ((data ?? []) as ShipmentRow[]).map(rowToShipment),
    meta: { total: count ?? 0, page, pageSize },
  };
}

export async function getShipment(id: string): Promise<Shipment | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await createReadClient()
    .from("shipments")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) dbError("get", error);
  return data ? rowToShipment(data as ShipmentRow) : null;
}

/** Newest first. Returns null when the shipment does not exist. */
export async function getShipmentEvents(id: string): Promise<ShipmentEvent[] | null> {
  if (!isUuid(id)) return null;
  const db = createReadClient();
  const exists = await db.from("shipments").select("id").eq("id", id).maybeSingle();
  if (exists.error) dbError("events/exists", exists.error);
  if (!exists.data) return null;

  const { data, error } = await db
    .from("shipment_events")
    .select("*")
    .eq("shipment_id", id)
    .order("created_at", { ascending: false })
    .order("seq", { ascending: false }); // same-timestamp events stay newest first
  if (error) dbError("events", error);
  return (data as ShipmentEventRow[]).map(rowToEvent);
}

const STATS_PAGE = 1000; // PostgREST returns at most 1000 rows per request

export async function getShipmentStats(): Promise<ShipmentStats> {
  const db = createReadClient();
  const rows: StatsInput[] = [];
  for (let from = 0; ; from += STATS_PAGE) {
    const { data, error } = await db
      .from("shipments")
      .select("status, delay_minutes, created_at, delivered_at")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + STATS_PAGE - 1);
    if (error) dbError("stats", error);
    for (const r of data as Pick<
      ShipmentRow,
      "status" | "delay_minutes" | "created_at" | "delivered_at"
    >[]) {
      rows.push({
        status: r.status,
        delayMinutes: r.delay_minutes,
        createdAt: new Date(r.created_at).toISOString(),
        deliveredAt: r.delivered_at ? new Date(r.delivered_at).toISOString() : null,
      });
    }
    if (data.length < STATS_PAGE) break;
  }
  return computeStats(rows);
}

// ---- writes ----------------------------------------------------------------

/**
 * Inserts shipments (status `pending`, ETA computed on the server) and their
 * `created` events with two bulk requests. Inputs must already be validated.
 * If the events cannot be written the shipments are removed again, so no
 * shipment ever exists without its history.
 */
export async function createShipments(inputs: CreateShipmentInput[]): Promise<Shipment[]> {
  if (!inputs.length) return [];
  const withProduct = inputs.some((v) => v.productId);
  const rows = inputs.map((v) => ({
    cargo: v.cargo,
    quantity_cases: v.quantityCases,
    status: "pending",
    origin_name: v.origin.name,
    origin_lat: v.origin.lat,
    origin_lng: v.origin.lng,
    destination_name: v.destination.name,
    destination_lat: v.destination.lat,
    destination_lng: v.destination.lng,
    current_lat: v.origin.lat,
    current_lng: v.origin.lng,
    progress: 0,
    delay_minutes: 0,
    eta: computeEta({ origin: v.origin, destination: v.destination, progress: 0, delayMinutes: 0 }).toISOString(),
    // Only sent when used: the column arrives with the Checkpoint 2 migration (B9).
    ...(withProduct ? { product_id: v.productId ?? null } : {}),
  }));

  const db = createAdminClient();
  const inserted = await db.from("shipments").insert(rows).select("*");
  if (inserted.error) dbError("create", inserted.error);
  const created = inserted.data as ShipmentRow[];

  const event = await db.from("shipment_events").insert(
    created.map((row) => ({
      shipment_id: row.id,
      type: "created",
      status: "pending",
      lat: row.origin_lat,
      lng: row.origin_lng,
      message: `Shipment ${row.reference} created`,
    })),
  );
  if (event.error) {
    await db.from("shipments").delete().in("id", created.map((r) => r.id));
    dbError("create/events", event.error);
  }
  return created.map(rowToShipment);
}

/** Validates the body of POST /api/shipments, then creates the shipment. */
export async function createShipment(input: unknown): Promise<Shipment> {
  const parsed = createShipmentInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiClientError(
      "VALIDATION_ERROR",
      "Check the highlighted fields",
      zodIssuesToFields(parsed.error),
    );
  }
  return (await createShipments([parsed.data]))[0];
}
