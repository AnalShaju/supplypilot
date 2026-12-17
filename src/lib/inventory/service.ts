/**
 * SERVER ONLY. Checkpoint 2 on Supabase: forecast reads (B10), restock approval (B11),
 * inventory seed and demand spike (B12). The forecasting itself is `forecast.ts`, unchanged;
 * recalculation and the activity log are `recalc.ts` (B13). Failures throw ApiClientError.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ZodError } from "zod";
import {
  BRANCHES,
  PRODUCTS,
  SUPPLY_HUB,
  branchPlace,
  getBranch,
  getProduct,
  isBranchId,
  isProductId,
} from "@/lib/inventory/catalog";
import {
  rowToApproval,
  rowToForecastEvent,
  type ApprovalRow,
  type ConsumptionRow,
  type ForecastEventRow,
} from "@/lib/inventory/db";
import { SCENARIO, SCENARIO_MARGIN_HOURS, baselineCoverDays, buildConsumption } from "@/lib/inventory/fixtures";
import { TARGET_COVER_DAYS, averageDailyDemand, type ConsumptionDay } from "@/lib/inventory/forecast";
import { forecastFromRows, loadForecasts, toForecast } from "@/lib/inventory/load";
import { filterAndSortForecasts, summarizeForecasts } from "@/lib/inventory/queries";
import { pairLabel, recalcPair, riskChange } from "@/lib/inventory/recalc";
import {
  approveRestockInputSchema,
  demandSpikeInputSchema,
  eventsLimitSchema,
  stockForecastQuerySchema,
} from "@/lib/inventory/schemas";
import type { ShipmentRow } from "@/lib/shipments/db";
import { dbError } from "@/lib/shipments/db-error";
import { ApiClientError } from "@/lib/shipments/errors";
import { zodIssuesToFields } from "@/lib/shipments/schemas";
import { createShipmentRows } from "@/lib/shipments/service";
import { applyPlan } from "@/lib/simulator/service";
import { planDepartAt } from "@/lib/simulator/plan";
import { rowToShipment } from "@/lib/shipments/db";
import { createAdminClient, createReadClient } from "@/lib/supabase/admin";
import type {
  ApproveRestockInput,
  DemandSpikeResult,
  ForecastEvent,
  InventorySeedResult,
  InventorySummary,
  RestockApproval,
  StockForecast,
  StockForecastDetail,
} from "@/types/inventory";

const HOUR = 3_600_000;
const APPROVAL_LOCK_MS = 15_000; // a stuck approval frees itself after this long
const CHUNK = 500;
const round1 = (n: number) => Math.round(n * 10) / 10;

const invalid = (error: ZodError, message: string) =>
  new ApiClientError("VALIDATION_ERROR", message, zodIssuesToFields(error));

// ---- reads (B10) -------------------------------------------------------------

export async function listForecasts(query: unknown = {}): Promise<StockForecast[]> {
  const parsed = stockForecastQuerySchema.safeParse(query);
  if (!parsed.success) throw invalid(parsed.error, "Invalid query");
  const all = await loadForecasts(createReadClient(), new Date());
  return filterAndSortForecasts(all.map(toForecast), parsed.data);
}

/** null for unknown ids, or when that pair has no inventory data (not seeded). */
export async function getForecastDetail(
  branchId: string,
  productId: string,
): Promise<StockForecastDetail | null> {
  if (!isBranchId(branchId) || !isProductId(productId)) return null;
  const [forecast] = await loadForecasts(createReadClient(), new Date(), { branchId, productId });
  return forecast ?? null;
}

export async function getSummary(): Promise<InventorySummary> {
  const all = await loadForecasts(createReadClient(), new Date());
  return summarizeForecasts(all.map(toForecast));
}

export async function listEvents(limit?: unknown): Promise<ForecastEvent[]> {
  const parsed = eventsLimitSchema.safeParse(limit);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Limit must be a whole number from 1 to 100", {
      limit: "Limit must be a whole number from 1 to 100",
    });
  }
  const { data, error } = await createReadClient()
    .from("forecast_events")
    .select("*")
    .order("created_at", { ascending: false })
    .order("seq", { ascending: false })
    .limit(parsed.data);
  if (error) dbError("events", error);
  return (data as ForecastEventRow[]).map(rowToForecastEvent);
}

export async function listApprovals(): Promise<RestockApproval[]> {
  const { data, error } = await createReadClient()
    .from("restock_approvals")
    .select("*")
    .order("approved_at", { ascending: false })
    .limit(100);
  if (error) dbError("approvals", error);
  return (data as ApprovalRow[]).map(rowToApproval);
}

// ---- approval (B11) ------------------------------------------------------------

/**
 * A person approved a restock. Creates a real shipment from the supply hub to the branch
 * through the same code as POST /api/shipments, stores the approval and logs the event.
 * 409 when no restock is recommended any more, which also stops a double approval: a short
 * lock on the item makes two simultaneous approvals impossible.
 */
export async function approveRestock(body: unknown): Promise<RestockApproval> {
  const parsed = approveRestockInputSchema.safeParse(body);
  if (!parsed.success) throw invalid(parsed.error, "Check the highlighted fields");
  const input: ApproveRestockInput = parsed.data;
  const { branchId, productId, quantityCases } = input;
  const branch = getBranch(branchId)!;
  const product = getProduct(productId)!;
  const db = createAdminClient();

  const existing = await db
    .from("inventory_levels")
    .select("branch_id")
    .eq("branch_id", branchId)
    .eq("product_id", productId)
    .maybeSingle();
  if (existing.error) dbError("approve/level", existing.error);
  if (!existing.data) {
    throw new ApiClientError("CONFLICT", "No inventory data yet. Seed inventory first.");
  }

  const nowIso = new Date().toISOString();
  const lock = await db
    .from("inventory_levels")
    .update({ approving_until: new Date(Date.now() + APPROVAL_LOCK_MS).toISOString() })
    .eq("branch_id", branchId)
    .eq("product_id", productId)
    .or(`approving_until.is.null,approving_until.lt.${nowIso}`)
    .select("branch_id");
  if (lock.error) dbError("approve/lock", lock.error);
  if (!lock.data.length) {
    throw new ApiClientError("CONFLICT", "An approval for this item is already in progress.");
  }

  try {
    const [before] = await loadForecasts(db, new Date(), { branchId, productId });
    if (!before?.recommendation) {
      throw new ApiClientError(
        "CONFLICT",
        "Stock is already covered. Refresh to see the latest recommendation.",
      );
    }

    const [shipment] = await createShipmentRows([
      {
        cargo: product.name,
        quantityCases,
        origin: SUPPLY_HUB,
        destination: branchPlace(branch),
        productId,
      },
    ]);

    const inserted = await db
      .from("restock_approvals")
      .insert({
        branch_id: branchId,
        product_id: productId,
        quantity_cases: quantityCases,
        recommended_quantity: before.recommendation.quantityCases,
        shipment_id: shipment.id,
        shipment_reference: shipment.reference,
      })
      .select("*")
      .single();
    if (inserted.error) {
      await db.from("shipments").delete().eq("id", shipment.id); // no shipment without its approval
      dbError("approve/insert", inserted.error);
    }

    await recalcPair(db, {
      branchId,
      productId,
      reason: "restock_approved",
      shipmentId: shipment.id,
      force: true,
      describe: (b, a) =>
        `${pairLabel(branchId, productId)}: restock approved, ${quantityCases} cases (${shipment.reference}), ${riskChange(b, a)}`,
    }).catch((e) => console.error("[recalc] approval:", e instanceof Error ? e.message.slice(0, 200) : e));

    return rowToApproval(inserted.data as ApprovalRow);
  } finally {
    await db
      .from("inventory_levels")
      .update({ approving_until: null })
      .eq("branch_id", branchId)
      .eq("product_id", productId);
  }
}

// ---- simulator: seed and spike (B12) -----------------------------------------

async function insertChunks(db: SupabaseClient, table: string, rows: object[], onConflict: string) {
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + CHUNK), { onConflict });
    if (error) dbError(`seed/${table}`, error);
  }
}

/**
 * Replaces all inventory data with a deterministic demo: 30 days of history per branch and
 * product, baseline stock covering 15 to 30 days, three shortages and the delay-sensitive pair.
 * Idempotent. Also removes earlier restock shipments, approvals and the activity log.
 */
export async function seedInventory(): Promise<InventorySeedResult> {
  const db = createAdminClient();
  const now = new Date();

  // 1. clear restock-related data (shipment events go with their shipments)
  for (const [table, column] of [
    ["restock_approvals", "id"],
    ["forecast_events", "id"],
    ["shipments", "product_id"],
  ] as const) {
    const { error } = await db.from(table).delete().not(column, "is", null);
    if (error) dbError(`seed/clear ${table}`, error);
  }

  // 2. history and baseline stock
  const history = new Map<string, ConsumptionDay[]>();
  const onHand = new Map<string, number>();
  const key = (b: string, p: string) => `${b}:${p}`;
  for (const b of BRANCHES) {
    for (const p of PRODUCTS) {
      const days = buildConsumption(b.id, p.id, now);
      history.set(key(b.id, p.id), days);
      onHand.set(key(b.id, p.id), Math.round(averageDailyDemand(days) * baselineCoverDays(b.id, p.id)));
    }
  }
  for (const s of [SCENARIO.critical, SCENARIO.high, SCENARIO.watch]) {
    const avg = averageDailyDemand(history.get(key(s.branchId, s.productId))!);
    onHand.set(key(s.branchId, s.productId), Math.max(1, Math.round(avg * s.coverDays)));
  }

  // 3. the delay-sensitive pair: a restock in transit that arrives SCENARIO_MARGIN_HOURS before stock runs out
  const d = SCENARIO.delaySensitive;
  const dKey = key(d.branchId, d.productId);
  const dAvg = averageDailyDemand(history.get(dKey)!);
  const [created] = await createShipmentRows([
    {
      cargo: getProduct(d.productId)!.name,
      quantityCases: Math.max(10, Math.ceil((dAvg * TARGET_COVER_DAYS) / 10) * 10),
      origin: SUPPLY_HUB,
      destination: branchPlace(getBranch(d.branchId)!),
      productId: d.productId,
    },
  ]);
  const departed = await applyPlan(created, planDepartAt(rowToShipment(created), 0.1, now));
  if (!departed) throw new ApiClientError("INTERNAL", "Something went wrong. Try again.");
  const hoursToEta = (Date.parse(departed.eta) - now.getTime()) / HOUR;
  onHand.set(dKey, Math.max(1, Math.round((dAvg * (hoursToEta + SCENARIO_MARGIN_HOURS)) / 24)));

  // 4. risks for every pair, computed here with the same forecast function the API uses
  const levelRows: object[] = [];
  const consumptionRows: object[] = [];
  const eventRows: object[] = [];
  const forecasts: StockForecast[] = [];
  for (const b of BRANCHES) {
    for (const p of PRODUCTS) {
      const k = key(b.id, p.id);
      const days = history.get(k)!;
      const f = forecastFromRows({
        level: { branch_id: b.id, product_id: p.id, on_hand: onHand.get(k)! },
        history: days,
        incoming: k === dKey ? [departed as ShipmentRow] : [],
        now,
      })!;
      forecasts.push(toForecast(f));
      levelRows.push({
        branch_id: b.id,
        product_id: p.id,
        on_hand: onHand.get(k),
        last_risk: f.risk,
        approving_until: null,
        updated_at: now.toISOString(),
      });
      for (const day of days) {
        consumptionRows.push({ branch_id: b.id, product_id: p.id, day: day.date, quantity: day.quantity });
      }
      if (f.risk !== "ok") {
        eventRows.push({
          branch_id: b.id,
          product_id: p.id,
          shipment_id: null,
          reason: "inventory_seeded",
          risk_before: null,
          risk_after: f.risk,
          message: `${pairLabel(b.id, p.id)}: ${f.risk} at seed`,
        });
      }
    }
  }

  // 5. store: upsert (no empty moment for readers), then drop history older than the window
  await insertChunks(db, "inventory_levels", levelRows, "branch_id,product_id");
  await insertChunks(db, "daily_consumption", consumptionRows, "branch_id,product_id,day");
  const firstDay = (consumptionRows[0] as ConsumptionRow).day;
  const stale = await db.from("daily_consumption").delete().lt("day", firstDay);
  if (stale.error) dbError("seed/stale", stale.error);
  if (eventRows.length) {
    const { error } = await db.from("forecast_events").insert(eventRows);
    if (error) dbError("seed/events", error);
  }

  return { items: forecasts.length, historyDays: history.get(dKey)!.length, scenarioShipments: 1 };
}

/**
 * Simulated demand increase: multiplies the last 3 days of consumption for one item, so its
 * 7-day average rises. No ids picks a random item (preferring ones that are healthy now).
 * Stock on hand is a snapshot and does not change.
 */
export async function demandSpike(body: unknown): Promise<DemandSpikeResult> {
  const parsed = demandSpikeInputSchema.safeParse(body);
  if (!parsed.success) throw invalid(parsed.error, "Check the highlighted fields");
  const { multiplier } = parsed.data;
  let { branchId, productId } = parsed.data;
  const db = createAdminClient();

  const all = await loadForecasts(db, new Date());
  if (!all.length) throw new ApiClientError("CONFLICT", "No inventory data yet. Seed inventory first.");
  if (!branchId || !productId) {
    const healthy = all.filter((f) => f.risk === "ok");
    const pool = healthy.length ? healthy : all;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    branchId = pick.branchId;
    productId = pick.productId;
  } else if (!all.some((f) => f.branchId === branchId && f.productId === productId)) {
    throw new ApiClientError("CONFLICT", "No inventory data yet. Seed inventory first.");
  }

  const recent = await db
    .from("daily_consumption")
    .select("*")
    .eq("branch_id", branchId)
    .eq("product_id", productId)
    .order("day", { ascending: false })
    .limit(7);
  if (recent.error) dbError("spike/read", recent.error);
  const rows = (recent.data as ConsumptionRow[]).reverse(); // oldest first
  const asDays = (list: ConsumptionRow[]) => list.map((r) => ({ date: r.day, quantity: r.quantity }));
  const previous = averageDailyDemand(asDays(rows));

  const spiked = rows.slice(-3).map((r) => ({ ...r, quantity: Math.round(r.quantity * multiplier) }));
  const written = await db.from("daily_consumption").upsert(spiked, { onConflict: "branch_id,product_id,day" });
  if (written.error) dbError("spike/write", written.error);
  const current = averageDailyDemand(asDays([...rows.slice(0, -3), ...spiked]));

  const bId = branchId;
  const pId = productId;
  await recalcPair(db, {
    branchId: bId,
    productId: pId,
    reason: "demand_spike",
    force: true,
    describe: (b, a) => `${pairLabel(bId, pId)}: demand up ${multiplier}x, ${riskChange(b, a)}`,
  }).catch((e) => console.error("[recalc] spike:", e instanceof Error ? e.message.slice(0, 200) : e));

  return {
    branchId,
    productId,
    multiplier,
    previousAverageDailyDemand: round1(previous),
    averageDailyDemand: round1(current),
  };
}
