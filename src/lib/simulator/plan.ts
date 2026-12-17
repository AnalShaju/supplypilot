/**
 * Pure simulator rules (TASKS.md section 5, "Tick rules"). Given a shipment,
 * decide what changes and which event to write. No I/O, so it is easy to test
 * with a seeded random source. The server service applies the result.
 */
import { DELAY_REASONS } from "@/lib/simulator/demo-data";
import { computeEta, interpolate } from "@/lib/shipments/eta";
import type { GeoPoint, Shipment, ShipmentEventType, ShipmentStatus } from "@/types/shipment";

/** Chance per tick that an in-transit shipment becomes delayed. */
export const DELAY_CHANCE = 0.1;
/** Chance per tick that a delayed shipment resumes. */
export const RESUME_CHANCE = 0.5;
/** Route progress added per tick: 8% to 15%. */
export const STEP_MIN = 0.08;
export const STEP_MAX = 0.15;

export interface ShipmentPatch {
  status: ShipmentStatus;
  progress: number;
  delayMinutes: number;
  currentLocation: GeoPoint;
  eta: string;
  deliveredAt: string | null;
}

export interface ChangePlan {
  patch: ShipmentPatch;
  event: { type: ShipmentEventType; message: string };
}

type Rand = () => number;

const pick = <T>(items: T[], rand: Rand): T => items[Math.floor(rand() * items.length)];
const round15 = (n: number) => Math.round(n / 15) * 15;

/** Position and ETA that follow from the shipment's status, progress and delay. */
function settle(
  s: Shipment,
  next: { status: ShipmentStatus; progress: number; delayMinutes: number },
  now: Date,
): ShipmentPatch {
  const delivered = next.status === "delivered";
  const deliveredAt = delivered ? now.toISOString() : null;
  return {
    ...next,
    currentLocation: interpolate(s.origin, s.destination, next.progress),
    eta: delivered
      ? deliveredAt!
      : computeEta({
          origin: s.origin,
          destination: s.destination,
          progress: next.progress,
          delayMinutes: next.delayMinutes,
          now,
        }).toISOString(),
    deliveredAt,
  };
}

/** One simulator step for one shipment. Returns null when nothing changes. */
export function planTick(s: Shipment, now: Date, rand: Rand = Math.random): ChangePlan | null {
  if (s.status === "delivered") return null;

  if (s.status === "pending") {
    return {
      patch: settle(s, { status: "in_transit", progress: s.progress, delayMinutes: s.delayMinutes }, now),
      event: { type: "departed", message: `Departed ${s.origin.name}` },
    };
  }

  if (s.status === "delayed") {
    if (rand() >= RESUME_CHANCE) return null; // still stuck
    return {
      patch: settle(s, { status: "in_transit", progress: s.progress, delayMinutes: s.delayMinutes }, now),
      event: { type: "resumed", message: "Back on route" },
    };
  }

  // in_transit
  const progress = Math.min(1, s.progress + STEP_MIN + rand() * (STEP_MAX - STEP_MIN));
  if (progress >= 1) {
    return {
      patch: settle(s, { status: "delivered", progress: 1, delayMinutes: s.delayMinutes }, now),
      event: { type: "delivered", message: `Delivered to ${s.destination.name}` },
    };
  }
  if (rand() < DELAY_CHANCE) {
    const minutes = round15(30 + rand() * 90);
    return {
      patch: settle(
        s,
        { status: "delayed", progress, delayMinutes: s.delayMinutes + minutes },
        now,
      ),
      event: { type: "delayed", message: `Delayed ${minutes} min: ${pick(DELAY_REASONS, rand)}` },
    };
  }
  return {
    patch: settle(s, { status: "in_transit", progress, delayMinutes: s.delayMinutes }, now),
    event: {
      type: "moved",
      message: `In transit, ${Math.round(progress * 100)}% of route covered`,
    },
  };
}

/** Adds `minutes` of delay and marks the shipment delayed. The caller rejects delivered shipments. */
export function planDelay(
  s: Shipment,
  minutes: number,
  now: Date,
  rand: Rand = Math.random,
): ChangePlan {
  return {
    patch: settle(
      s,
      { status: "delayed", progress: s.progress, delayMinutes: s.delayMinutes + minutes },
      now,
    ),
    event: { type: "delayed", message: `Delayed ${minutes} min: ${pick(DELAY_REASONS, rand)}` },
  };
}

/** A shipment that has just left its origin and is already `progress` of the way (used by the inventory seed). */
export function planDepartAt(s: Shipment, progress: number, now: Date): ChangePlan {
  return {
    patch: settle(s, { status: "in_transit", progress, delayMinutes: s.delayMinutes }, now),
    event: { type: "departed", message: `Departed ${s.origin.name}` },
  };
}
