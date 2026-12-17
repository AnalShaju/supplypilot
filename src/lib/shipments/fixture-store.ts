import { DEMO_BRANCHES, DEMO_CARGO, DELAY_REASONS } from "@/lib/simulator/demo-data";
import { computeEta, interpolate } from "@/lib/shipments/eta";
import { getBranchByPlaceName } from "@/lib/inventory/catalog";
import { ApiClientError } from "@/lib/shipments/errors";
import { buildFixtures, makeEvent } from "@/lib/shipments/fixtures";
import {
  createShipmentInputSchema,
  delayBodySchema,
  seedBodySchema,
  shipmentListQuerySchema,
  zodIssuesToFields,
} from "@/lib/shipments/schemas";
import { computeStats } from "@/lib/shipments/stats";
import type {
  CreateShipmentInput,
  ListMeta,
  ResetResult,
  SeedResult,
  Shipment,
  ShipmentEvent,
  ShipmentEventType,
  ShipmentListQuery,
  ShipmentStats,
  TickResult,
} from "@/types/shipment";

/**
 * In-memory stand-in for the API, used until B6 swaps in real fetch calls.
 * It enforces the same validation and error codes as the contract in TASKS.md.
 * State is saved per browser tab for reloads and is not shared across devices.
 */
let initial: ReturnType<typeof buildFixtures> | null = null;
let shipments: Shipment[] = [];
let events: ShipmentEvent[] = [];
const listeners = new Set<() => void>();
const storageKey = "supplypilot:shipment-demo:v1";

function persist() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ shipments, events }));
  } catch {
    // Keep the demo working in memory if browser storage is unavailable.
  }
}

/** Notification for every shipment event written, delivered after the whole operation finishes. */
export interface ShipmentChange {
  type: ShipmentEventType;
  shipment: Shipment; // snapshot at the time of the event
}
const observers = new Set<(change: ShipmentChange) => void>();
let queued: ShipmentChange[] = [];

/** Lets the inventory store react to delays, deliveries and new shipments (the fixture-mode twin of B13). */
export function observeShipments(observer: (change: ShipmentChange) => void): () => void {
  observers.add(observer);
  return () => {
    observers.delete(observer);
  };
}

function record(s: Shipment, type: ShipmentEventType, message: string, at: Date) {
  events.push(makeEvent(s, type, message, at));
  queued.push({ type, shipment: { ...s } });
}

/** Tell observers, then subscribers. Call once at the end of every write. */
function flush() {
  const batch = queued;
  queued = [];
  for (const change of batch) observers.forEach((o) => o(change));
  emit();
}

function ensureLoaded() {
  if (!initial) {
    initial = buildFixtures();
    shipments = initial.shipments;
    events = initial.events;
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
          const saved = JSON.parse(raw);
          if (Array.isArray(saved.shipments) && Array.isArray(saved.events)) {
            shipments = saved.shipments;
            events = saved.events;
          }
        }
      } catch {
        // Use the initial demo fixtures if there is no readable saved state.
      }
      persist();
    }
  }
}
const emit = () => {
  persist();
  listeners.forEach((listener) => listener());
};

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const round15 = (n: number) => Math.round(n / 15) * 15;

function nextReference(): string {
  const max = shipments.reduce(
    (m, s) => Math.max(m, Number(s.reference.replace("DM-", "")) || 0),
    1000,
  );
  return `DM-${max + 1}`;
}

function recompute(s: Shipment, now: Date) {
  s.currentLocation = interpolate(s.origin, s.destination, s.progress);
  s.eta = computeEta({
    origin: s.origin,
    destination: s.destination,
    progress: s.progress,
    delayMinutes: s.delayMinutes,
    now,
  }).toISOString();
  s.updatedAt = now.toISOString();
}

function insertShipment(
  input: CreateShipmentInput,
  opts: { inTransitAt?: number } = {},
): Shipment {
  const now = new Date();
  const shipment: Shipment = {
    id: crypto.randomUUID(),
    reference: nextReference(),
    cargo: input.cargo,
    quantityCases: input.quantityCases,
    status: "pending",
    origin: input.origin,
    destination: input.destination,
    currentLocation: { lat: input.origin.lat, lng: input.origin.lng },
    progress: 0,
    delayMinutes: 0,
    eta: "",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    deliveredAt: null,
    productId: input.productId ?? null,
  };
  recompute(shipment, now);
  shipments.push(shipment);
  record(shipment, "created", `Shipment ${shipment.reference} created`, now);
  if (opts.inTransitAt !== undefined) {
    shipment.status = "in_transit";
    shipment.progress = opts.inTransitAt;
    recompute(shipment, now);
    record(shipment, "departed", `Departed ${shipment.origin.name}`, now);
  }
  return shipment;
}

// ---- reads -----------------------------------------------------------------

export function listShipments(
  query: ShipmentListQuery = {},
): { items: Shipment[]; meta: ListMeta } {
  ensureLoaded();
  const parsed = shipmentListQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Invalid query", zodIssuesToFields(parsed.error));
  }
  const { search, status, sort, order, page, pageSize } = parsed.data;

  const term = search?.toLowerCase();
  let rows = shipments.filter(
    (s) =>
      (!status?.length || status.includes(s.status)) &&
      (!term ||
        s.reference.toLowerCase().includes(term) ||
        s.origin.name.toLowerCase().includes(term) ||
        s.destination.name.toLowerCase().includes(term)),
  );

  const key = sort === "eta" ? "eta" : "createdAt";
  rows = [...rows].sort((a, b) => a[key].localeCompare(b[key]) * (order === "asc" ? 1 : -1));

  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize).map((s) => ({ ...s })),
    meta: { total: rows.length, page, pageSize },
  };
}

export function getShipment(id: string): Shipment | null {
  ensureLoaded();
  const s = shipments.find((x) => x.id === id);
  return s ? { ...s } : null;
}

/** Newest first. Returns null when the shipment does not exist. */
export function getEvents(id: string): ShipmentEvent[] | null {
  ensureLoaded();
  if (!shipments.some((s) => s.id === id)) return null;
  // Reverse first so events with the same timestamp keep newest-first order (sort is stable).
  return events
    .filter((e) => e.shipmentId === id)
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((e) => ({ ...e }));
}

export function getStats(): ShipmentStats {
  ensureLoaded();
  return computeStats(shipments);
}

// ---- writes ----------------------------------------------------------------

export function createShipment(input: CreateShipmentInput): Shipment {
  ensureLoaded();
  const parsed = createShipmentInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Check the highlighted fields", zodIssuesToFields(parsed.error));
  }
  const created = insertShipment(parsed.data);
  flush();
  return { ...created };
}

export function seed(count?: number): SeedResult {
  ensureLoaded();
  const parsed = seedBodySchema.safeParse({ count });
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Count must be a whole number from 1 to 20", zodIssuesToFields(parsed.error));
  }
  for (let i = 0; i < parsed.data.count; i++) {
    const origin = pick(DEMO_BRANCHES);
    const destination = pick(DEMO_BRANCHES.filter((b) => b.name !== origin.name));
    insertShipment({
      cargo: pick(DEMO_CARGO),
      quantityCases: 10 + Math.floor(Math.random() * 190),
      origin,
      destination,
    });
  }
  flush();
  return { created: parsed.data.count };
}

export function tick(): TickResult {
  ensureLoaded();
  const result: TickResult = { updated: 0, delayed: 0, delivered: 0 };
  const now = new Date();

  for (const s of shipments) {
    if (s.status === "delivered") continue;

    if (s.status === "pending") {
      s.status = "in_transit";
      recompute(s, now);
      record(s, "departed", `Departed ${s.origin.name}`, now);
    } else if (s.status === "delayed") {
      if (Math.random() < 0.5) {
        s.status = "in_transit";
        recompute(s, now);
        record(s, "resumed", "Back on route", now);
      } else {
        continue;
      }
    } else {
      s.progress = Math.min(1, s.progress + 0.08 + Math.random() * 0.07);
      if (s.progress >= 1) {
        s.status = "delivered";
        s.deliveredAt = now.toISOString();
        recompute(s, now);
        s.eta = s.deliveredAt;
        record(s, "delivered", `Delivered to ${s.destination.name}`, now);
        result.delivered += 1;
      } else if (Math.random() < 0.1) {
        const minutes = round15(30 + Math.random() * 90);
        s.status = "delayed";
        s.delayMinutes += minutes;
        recompute(s, now);
        record(s, "delayed", `Delayed ${minutes} min: ${pick(DELAY_REASONS)}`, now);
        result.delayed += 1;
      } else {
        recompute(s, now);
        record(s, "moved", `In transit, ${Math.round(s.progress * 100)}% of route covered`, now);
      }
    }
    result.updated += 1;
  }

  if (result.updated) flush();
  return result;
}

export function delay(opts: { shipmentId?: string; minutes?: number } = {}): Shipment {
  ensureLoaded();
  const parsed = delayBodySchema.safeParse(opts);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Minutes must be a whole number from 15 to 480", zodIssuesToFields(parsed.error));
  }
  const { shipmentId, minutes } = parsed.data;

  let target: Shipment | undefined;
  if (shipmentId) {
    target = shipments.find((s) => s.id === shipmentId);
    if (!target) throw new ApiClientError("NOT_FOUND", "Shipment not found");
    if (target.status === "delivered") {
      throw new ApiClientError("CONFLICT", "This shipment is already delivered");
    }
  } else {
    const candidates = shipments.filter((s) => s.status === "in_transit" || s.status === "delayed");
    if (!candidates.length) {
      throw new ApiClientError("CONFLICT", "No shipment in transit to delay. Run the simulator first.");
    }
    target = pick(candidates);
  }

  const now = new Date();
  target.status = "delayed";
  target.delayMinutes += minutes;
  recompute(target, now);
  record(target, "delayed", `Delayed ${minutes} min: ${pick(DELAY_REASONS)}`, now);
  flush();
  return { ...target };
}

export function reset(): ResetResult {
  ensureLoaded();
  const deleted = shipments.length;
  shipments = [];
  events = [];
  flush();
  return { deleted };
}

// ---- helpers for the inventory store (Checkpoint 2) --------------------------

/** All shipments, copied. */
export function allShipments(): Shipment[] {
  ensureLoaded();
  return shipments.map((s) => ({ ...s }));
}

/**
 * Creates a shipment without validation, optionally already in transit.
 * Used by the inventory seed for its scenario shipment. Does not notify; the caller does via `announce()`.
 */
export function createShipmentInternal(input: CreateShipmentInput, opts?: { inTransitAt?: number }): Shipment {
  ensureLoaded();
  return { ...insertShipment(input, opts) };
}

/** Removes every shipment that restocks a product (productId set), with its events. */
export function deleteRestockShipments(): number {
  ensureLoaded();
  const ids = new Set(shipments.filter((s) => s.productId !== null).map((s) => s.id));
  shipments = shipments.filter((s) => !ids.has(s.id));
  events = events.filter((e) => !ids.has(e.shipmentId));
  return ids.size;
}

/** Notify subscribers after internal changes (drops queued observer notifications). */
export function announce() {
  queued = [];
  emit();
}

/** Destination branch id of a shipment, derived from its destination name. */
export const destinationBranchId = (s: Shipment): string | null =>
  s.productId ? (getBranchByPlaceName(s.destination.name)?.id ?? null) : null;
