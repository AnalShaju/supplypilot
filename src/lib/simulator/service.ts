/**
 * SERVER ONLY. Simulator operations on Supabase: seed, tick, delay, reset.
 * Every change to a shipment writes exactly one `shipment_events` row.
 *
 * Concurrency: each update only applies if the row still has the `updated_at`
 * we read (a trigger refreshes it on every update). Two tabs ticking at the
 * same time therefore cannot advance the same shipment twice.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { rowToShipment, type ShipmentRow } from "@/lib/shipments/db";
import { ApiClientError } from "@/lib/shipments/errors";
import {
  delayBodySchema,
  seedBodySchema,
  zodIssuesToFields,
} from "@/lib/shipments/schemas";
import { dbError } from "@/lib/shipments/db-error";
import { recalcShipmentChanges, type ShipmentChangeRef } from "@/lib/inventory/recalc";
import { createShipments, isUuid } from "@/lib/shipments/service";
import { DEMO_BRANCHES, DEMO_CARGO } from "@/lib/simulator/demo-data";
import { planDelay, planTick, type ChangePlan } from "@/lib/simulator/plan";
import type { ResetResult, SeedResult, Shipment, TickResult } from "@/types/shipment";

const ACTIVE = ["pending", "in_transit", "delayed"];
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/**
 * Applies a plan if the row is unchanged since it was read. Returns the updated
 * row, or null when someone else changed it first (nothing is written).
 * Does not run the inventory recalculation: the caller does, once per request.
 */
export async function applyPlan(row: ShipmentRow, plan: ChangePlan): Promise<ShipmentRow | null> {
  const db = createAdminClient();
  const { patch, event } = plan;

  const updated = await db
    .from("shipments")
    .update({
      status: patch.status,
      progress: patch.progress,
      delay_minutes: patch.delayMinutes,
      current_lat: patch.currentLocation.lat,
      current_lng: patch.currentLocation.lng,
      eta: patch.eta,
      delivered_at: patch.deliveredAt,
    })
    .eq("id", row.id)
    .eq("updated_at", row.updated_at)
    .select("*");
  if (updated.error) dbError("simulator/update", updated.error);
  if (!updated.data.length) return null;

  const written = await db.from("shipment_events").insert({
    shipment_id: row.id,
    type: event.type,
    status: patch.status,
    lat: patch.currentLocation.lat,
    lng: patch.currentLocation.lng,
    message: event.message,
    // No created_at: the database stamps it, so `created` and later events share one clock
    // and the history never sorts out of order when the app clock is slightly off.
  });
  if (written.error) dbError("simulator/event", written.error);
  return updated.data[0] as ShipmentRow;
}

export async function seedShipments(body: unknown): Promise<SeedResult> {
  const parsed = seedBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiClientError(
      "VALIDATION_ERROR",
      "Count must be a whole number from 1 to 20",
      zodIssuesToFields(parsed.error),
    );
  }
  const inputs = Array.from({ length: parsed.data.count }, () => {
    const origin = pick(DEMO_BRANCHES);
    return {
      cargo: pick(DEMO_CARGO),
      quantityCases: 10 + Math.floor(Math.random() * 190),
      origin,
      destination: pick(DEMO_BRANCHES.filter((b) => b.name !== origin.name)),
    };
  });
  const created = await createShipments(inputs);
  return { created: created.length };
}

export async function tickShipments(): Promise<TickResult> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("shipments")
    .select("*")
    .in("status", ACTIVE)
    .order("created_at", { ascending: true })
    .limit(500);
  if (error) dbError("simulator/tick/read", error);

  const now = new Date();
  const results = await Promise.allSettled(
    (data as ShipmentRow[]).map(async (row) => {
      const plan = planTick(rowToShipment(row), now);
      return plan ? { plan, applied: await applyPlan(row, plan) } : null;
    }),
  );

  const result: TickResult = { updated: 0, delayed: 0, delivered: 0 };
  const changes: ShipmentChangeRef[] = [];
  let failed = 0;
  for (const r of results) {
    if (r.status === "rejected") {
      failed += 1;
      continue;
    }
    if (!r.value?.applied) continue; // stayed delayed, or changed by another request
    changes.push({ type: r.value.plan.event.type, row: r.value.applied });
    result.updated += 1;
    if (r.value.plan.event.type === "delayed") result.delayed += 1;
    if (r.value.plan.event.type === "delivered") result.delivered += 1;
  }
  // Restock shipments that moved, were delayed or delivered change their branch's forecast.
  await recalcShipmentChanges(changes);
  if (failed) {
    // Details were logged where each write failed; the other shipments did move.
    throw new ApiClientError("INTERNAL", "Something went wrong. Try again.");
  }
  return result;
}

export async function delayShipment(body: unknown): Promise<Shipment> {
  const parsed = delayBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiClientError(
      "VALIDATION_ERROR",
      "Minutes must be a whole number from 15 to 480",
      zodIssuesToFields(parsed.error),
    );
  }
  const { shipmentId, minutes } = parsed.data;
  const db = createAdminClient();

  // Another request may change the shipment between our read and write: re-read and retry.
  for (let attempt = 0; attempt < 3; attempt++) {
    let row: ShipmentRow;
    if (shipmentId) {
      if (!isUuid(shipmentId)) throw new ApiClientError("NOT_FOUND", "Shipment not found");
      const { data, error } = await db.from("shipments").select("*").eq("id", shipmentId).maybeSingle();
      if (error) dbError("simulator/delay/read", error);
      if (!data) throw new ApiClientError("NOT_FOUND", "Shipment not found");
      row = data as ShipmentRow;
      if (row.status === "delivered") {
        throw new ApiClientError("CONFLICT", "This shipment is already delivered");
      }
    } else {
      const { data, error } = await db
        .from("shipments")
        .select("*")
        .in("status", ["in_transit", "delayed"])
        .limit(100);
      if (error) dbError("simulator/delay/read", error);
      if (!data.length) {
        throw new ApiClientError("CONFLICT", "No shipment in transit to delay. Run the simulator first.");
      }
      row = pick(data as ShipmentRow[]);
    }

    const applied = await applyPlan(row, planDelay(rowToShipment(row), minutes, new Date()));
    if (applied) {
      await recalcShipmentChanges([{ type: "delayed", row: applied }]);
      return rowToShipment(applied);
    }
  }
  throw new ApiClientError("CONFLICT", "The shipment keeps changing. Try again.");
}

export async function resetDemoData(): Promise<ResetResult> {
  const { data, error } = await createAdminClient().rpc("reset_demo_data");
  if (error) dbError("simulator/reset", error);
  return { deleted: Number(data ?? 0) };
}
