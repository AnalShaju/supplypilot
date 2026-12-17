/**
 * SERVER ONLY. Builds forecasts from live database rows: stored stock and history plus the
 * restock shipments that are still on their way. Nothing here is cached or stored (TASKS.md 9.1),
 * so a delayed, delivered or new shipment is reflected on the very next read.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getBranch } from "@/lib/inventory/catalog";
import {
  pairKey,
  type ConsumptionRow,
  type LevelRow,
} from "@/lib/inventory/db";
import {
  computeForecast,
  transitHoursToBranch,
  type ConsumptionDay,
  type IncomingInput,
} from "@/lib/inventory/forecast";
import { dbError } from "@/lib/shipments/db-error";
import type { ShipmentRow } from "@/lib/shipments/db";
import type { StockForecast, StockForecastDetail } from "@/types/inventory";

const PAGE = 1000; // PostgREST returns at most 1000 rows per request

/** Reads every row of a query, a page at a time. */
export async function fetchAll<T>(
  action: string,
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) dbError(action, error);
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE) break;
  }
  return rows;
}

export interface PairFilter {
  branchId?: string;
  productId?: string;
}

/** Restock shipments that are not delivered yet, for one pair or for everything. */
export async function loadIncoming(db: SupabaseClient, filter: PairFilter = {}): Promise<ShipmentRow[]> {
  return fetchAll<ShipmentRow>("inventory/incoming", (from, to) => {
    let q = db
      .from("shipments")
      .select("*")
      .not("product_id", "is", null)
      .not("destination_branch_id", "is", null)
      .in("status", ["pending", "in_transit", "delayed"]);
    if (filter.branchId) q = q.eq("destination_branch_id", filter.branchId);
    if (filter.productId) q = q.eq("product_id", filter.productId);
    return q.order("id", { ascending: true }).range(from, to);
  });
}

/** One pair's forecast from already loaded rows. Pure; shared by reads, recalculation and the seed. */
export function forecastFromRows(args: {
  level: Pick<LevelRow, "branch_id" | "product_id" | "on_hand">;
  history: ConsumptionDay[]; // oldest first
  incoming: ShipmentRow[]; // only this pair's undelivered restock shipments
  now: Date;
}): StockForecastDetail | null {
  const branch = getBranch(args.level.branch_id);
  if (!branch) return null;
  const incoming: IncomingInput[] = args.incoming.map((s) => ({
    shipmentId: s.id,
    reference: s.reference,
    quantityCases: s.quantity_cases,
    status: s.status,
    eta: new Date(s.eta).toISOString(),
    delayMinutes: s.delay_minutes,
  }));
  return computeForecast({
    branchId: args.level.branch_id,
    productId: args.level.product_id,
    onHand: args.level.on_hand,
    consumption: args.history,
    incoming,
    transitHours: transitHoursToBranch(branch),
    now: args.now,
  });
}

/** Forecasts (with history and projection) for every stored pair, or for one pair. Empty before seeding. */
export async function loadForecasts(
  db: SupabaseClient,
  now: Date,
  filter: PairFilter = {},
): Promise<StockForecastDetail[]> {
  const levels = await fetchAll<LevelRow>("inventory/levels", (from, to) => {
    let q = db.from("inventory_levels").select("*");
    if (filter.branchId) q = q.eq("branch_id", filter.branchId);
    if (filter.productId) q = q.eq("product_id", filter.productId);
    return q.order("branch_id").order("product_id").range(from, to);
  });
  if (!levels.length) return [];

  const [consumption, incoming] = await Promise.all([
    fetchAll<ConsumptionRow>("inventory/consumption", (from, to) => {
      let q = db.from("daily_consumption").select("*");
      if (filter.branchId) q = q.eq("branch_id", filter.branchId);
      if (filter.productId) q = q.eq("product_id", filter.productId);
      return q
        .order("branch_id")
        .order("product_id")
        .order("day", { ascending: true })
        .range(from, to);
    }),
    loadIncoming(db, filter),
  ]);

  const history = new Map<string, ConsumptionDay[]>();
  for (const r of consumption) {
    const key = pairKey(r.branch_id, r.product_id);
    (history.get(key) ?? history.set(key, []).get(key)!).push({ date: r.day, quantity: r.quantity });
  }
  const arriving = new Map<string, ShipmentRow[]>();
  for (const s of incoming) {
    const key = pairKey(s.destination_branch_id!, s.product_id!);
    (arriving.get(key) ?? arriving.set(key, []).get(key)!).push(s);
  }

  const out: StockForecastDetail[] = [];
  for (const level of levels) {
    const key = pairKey(level.branch_id, level.product_id);
    const forecast = forecastFromRows({
      level,
      history: history.get(key) ?? [],
      incoming: arriving.get(key) ?? [],
      now,
    });
    if (forecast) out.push(forecast);
  }
  return out;
}

/** Drops the detail-only fields. */
export const toForecast = (d: StockForecastDetail): StockForecast => ({
  branchId: d.branchId,
  productId: d.productId,
  onHand: d.onHand,
  averageDailyDemand: d.averageDailyDemand,
  daysOfCover: d.daysOfCover,
  stockoutAt: d.stockoutAt,
  risk: d.risk,
  incoming: d.incoming,
  recommendation: d.recommendation,
  asOf: d.asOf,
});
