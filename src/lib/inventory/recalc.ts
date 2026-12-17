/**
 * SERVER ONLY. B13: automatic recalculation. Whenever a restock shipment is created, moves, is
 * delayed or is delivered (or an approval, spike or seed happens), recompute the affected
 * branch and product pairs, compare with `inventory_levels.last_risk`, store the new risk and
 * write a `forecast_events` row.
 *
 * Logging rules (same as the fixture store):
 *  - delays, deliveries, approvals and spikes are always logged ("risk stays X" when unchanged)
 *  - shipment creation and movement are logged only when the risk changes
 *  - the seed logs every pair that is not `ok`
 *
 * Stock itself is added by the database trigger on delivery, so by the time we run the new
 * on-hand value is already stored.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getBranch, getProduct } from "@/lib/inventory/catalog";
import type { ForecastEventRow } from "@/lib/inventory/db";
import { loadForecasts } from "@/lib/inventory/load";
import { dbError } from "@/lib/shipments/db-error";
import type { ShipmentRow } from "@/lib/shipments/db";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ForecastEventReason, RiskLevel, StockForecastDetail } from "@/types/inventory";
import type { ShipmentEventType } from "@/types/shipment";

export const riskChange = (before: RiskLevel | null, after: RiskLevel) =>
  before === after ? `risk stays ${after}` : `risk ${before ?? "none"} to ${after}`;

export const pairLabel = (branchId: string, productId: string) =>
  `${getBranch(branchId)?.name ?? branchId}, ${getProduct(productId)?.name ?? productId}`;

export interface LoggedChange {
  branchId: string;
  productId: string;
  reason: ForecastEventReason;
  shipmentId?: string;
  /** Log even when the risk did not change. */
  force: boolean;
  describe: (before: RiskLevel | null, after: RiskLevel) => string;
}

/**
 * Stores `forecast.risk` as the pair's last risk and writes the event. `before` is the risk the
 * caller last knew. A non-forced change is only logged by whoever wins the update, so two
 * requests racing on the same transition write one event, not two.
 * Returns the risk now stored.
 */
export async function recordRisk(
  db: SupabaseClient,
  forecast: StockForecastDetail,
  before: RiskLevel | null,
  change: LoggedChange,
): Promise<RiskLevel> {
  const after = forecast.risk;
  if (!change.force && before === after) return after;

  let update = db
    .from("inventory_levels")
    .update({ last_risk: after, updated_at: new Date().toISOString() })
    .eq("branch_id", change.branchId)
    .eq("product_id", change.productId);
  if (!change.force) update = before === null ? update.is("last_risk", null) : update.eq("last_risk", before);
  const { data, error } = await update.select("branch_id");
  if (error) dbError("recalc/risk", error);
  if (!change.force && !data?.length) return after; // another request already logged this change

  const inserted = await db.from("forecast_events").insert({
    branch_id: change.branchId,
    product_id: change.productId,
    shipment_id: change.shipmentId ?? null,
    reason: change.reason,
    risk_before: before,
    risk_after: after,
    message: change.describe(before, after),
  } satisfies Omit<ForecastEventRow, "id" | "seq" | "created_at">);
  if (inserted.error) dbError("recalc/event", inserted.error);
  return after;
}

/** Recomputes one pair now and logs it. Used by approvals and demand spikes. */
export async function recalcPair(
  db: SupabaseClient,
  change: LoggedChange,
): Promise<StockForecastDetail | null> {
  const [forecast] = await loadForecasts(db, new Date(), {
    branchId: change.branchId,
    productId: change.productId,
  });
  if (!forecast) return null;
  const { data, error } = await db
    .from("inventory_levels")
    .select("last_risk")
    .eq("branch_id", change.branchId)
    .eq("product_id", change.productId)
    .maybeSingle();
  if (error) dbError("recalc/level", error);
  await recordRisk(db, forecast, (data?.last_risk as RiskLevel | null) ?? null, change);
  return forecast;
}

export interface ShipmentChangeRef {
  type: ShipmentEventType;
  /** The shipment row as it is after the change. */
  row: ShipmentRow;
}

/**
 * Recalculates after shipment changes. Call it once per request with every change made.
 * Never throws: the shipment change is already saved, so a failure here is logged and the
 * next change repairs the stored risk.
 */
export async function recalcShipmentChanges(changes: ShipmentChangeRef[]): Promise<void> {
  const relevant = changes.filter((c) => c.row.product_id && c.row.destination_branch_id);
  if (!relevant.length) return;
  try {
    const db = createAdminClient();
    const now = new Date();
    const loaded = new Map<string, StockForecastDetail | null>();
    const known = new Map<string, RiskLevel | null>();

    for (const { type, row } of relevant) {
      const branchId = row.destination_branch_id!;
      const productId = row.product_id!;
      const key = `${branchId}:${productId}`;

      if (!loaded.has(key)) {
        const [forecast] = await loadForecasts(db, now, { branchId, productId });
        loaded.set(key, forecast ?? null);
        if (forecast) {
          const level = await db
            .from("inventory_levels")
            .select("last_risk")
            .eq("branch_id", branchId)
            .eq("product_id", productId)
            .maybeSingle();
          if (level.error) dbError("recalc/level", level.error);
          known.set(key, (level.data?.last_risk as RiskLevel | null) ?? null);
        }
      }
      const forecast = loaded.get(key);
      if (!forecast) continue; // inventory not seeded for this pair

      const where = pairLabel(branchId, productId);
      const ref = row.reference;
      const base = { branchId, productId, shipmentId: row.id };
      let change: LoggedChange;
      if (type === "delivered") {
        change = {
          ...base, reason: "shipment_delivered", force: true,
          describe: (b, a) => `${where}: shipment ${ref} delivered, +${row.quantity_cases} cases, ${riskChange(b, a)}`,
        };
      } else if (type === "delayed") {
        change = {
          ...base, reason: "shipment_delayed", force: true,
          describe: (b, a) => `${where}: shipment ${ref} delayed, ${riskChange(b, a)}`,
        };
      } else if (type === "created") {
        change = {
          ...base, reason: "shipment_created", force: false,
          describe: (b, a) => `${where}: shipment ${ref} created, ${riskChange(b, a)}`,
        };
      } else {
        // departed, moved, resumed: the ETA changed; log only if the risk did
        change = {
          ...base, reason: "shipment_moved", force: false,
          describe: (b, a) => `${where}: shipment ${ref} progressed, ${riskChange(b, a)}`,
        };
      }
      known.set(key, await recordRisk(db, forecast, known.get(key) ?? null, change));
    }
  } catch (error) {
    console.error("[recalc] failed:", error instanceof Error ? error.message.slice(0, 200) : error);
  }
}
