import {
  BRANCHES,
  PRODUCTS,
  SUPPLY_HUB,
  branchPlace,
  getBranch,
  getBranchByPlaceName,
  getProduct,
} from "@/lib/inventory/catalog";
import {
  SCENARIO,
  SCENARIO_MARGIN_HOURS,
  baselineCoverDays,
  buildConsumption,
} from "@/lib/inventory/fixtures";
import {
  HISTORY_DAYS,
  TARGET_COVER_DAYS,
  averageDailyDemand,
  computeForecast,
  transitHoursToBranch,
  type ConsumptionDay,
} from "@/lib/inventory/forecast";
import { filterAndSortForecasts, summarizeForecasts } from "@/lib/inventory/queries";
import {
  approveRestockInputSchema,
  demandSpikeInputSchema,
  eventsLimitSchema,
  stockForecastQuerySchema,
} from "@/lib/inventory/schemas";
import { ApiClientError } from "@/lib/shipments/errors";
import {
  allShipments,
  announce,
  createShipment,
  createShipmentInternal,
  deleteRestockShipments,
  observeShipments,
  type ShipmentChange,
} from "@/lib/shipments/fixture-store";
import { zodIssuesToFields } from "@/lib/shipments/schemas";
import type {
  DemandSpikeInput,
  DemandSpikeResult,
  ForecastEvent,
  ForecastEventReason,
  InventorySeedResult,
  InventorySummary,
  RestockApproval,
  RiskLevel,
  StockForecast,
  StockForecastDetail,
  StockForecastQuery,
  ApproveRestockInput,
} from "@/types/inventory";
import type { Shipment } from "@/types/shipment";

/**
 * In-memory stand-in for the inventory API until B14. Mirrors the contract in TASKS.md 9.6 and the
 * recalculation rules of B13: forecasts are computed on every read from live shipments. Logged as forecast
 * events: every delay and delivery of a restock shipment, every approval and demand spike, seeded risks, and
 * any risk change caused by a new or moving shipment.
 * State is per browser tab, so it is NOT shared across devices.
 */
interface Level {
  onHand: number;
  lastRisk: RiskLevel | null;
}

const HOUR = 3_600_000;
const levels = new Map<string, Level>();
const consumption = new Map<string, ConsumptionDay[]>();
let approvals: RestockApproval[] = [];
let events: ForecastEvent[] = [];
const listeners = new Set<() => void>();
let loaded = false;
let seeding = false;
let approving = false;

const key = (branchId: string, productId: string) => `${branchId}:${productId}`;
const emit = () => listeners.forEach((l) => l());
const round1 = (n: number) => Math.round(n * 10) / 10;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  observeShipments(onShipmentChange);
  seedInternal();
}

// ---- forecasting -----------------------------------------------------------

function computePair(
  branchId: string,
  productId: string,
  shipments: Shipment[],
  now: Date,
): StockForecastDetail | null {
  const level = levels.get(key(branchId, productId));
  const history = consumption.get(key(branchId, productId));
  const branch = getBranch(branchId);
  if (!level || !history || !branch) return null;

  const incoming = shipments
    .filter(
      (s) =>
        s.productId === productId &&
        s.status !== "delivered" &&
        getBranchByPlaceName(s.destination.name)?.id === branchId,
    )
    .map((s) => ({
      shipmentId: s.id,
      reference: s.reference,
      quantityCases: s.quantityCases,
      status: s.status,
      eta: s.eta,
      delayMinutes: s.delayMinutes,
    }));

  return computeForecast({
    branchId,
    productId,
    onHand: level.onHand,
    consumption: history,
    incoming,
    transitHours: transitHoursToBranch(branch),
    now,
  });
}

function computeAll(): StockForecastDetail[] {
  const shipments = allShipments();
  const now = new Date();
  const rows: StockForecastDetail[] = [];
  for (const b of BRANCHES) {
    for (const p of PRODUCTS) {
      const f = computePair(b.id, p.id, shipments, now);
      if (f) rows.push(f);
    }
  }
  return rows;
}

const toForecast = (d: StockForecastDetail): StockForecast => ({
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

// ---- recalculation and the activity log -----------------------------------------

function pushEvent(e: Omit<ForecastEvent, "id" | "createdAt">) {
  events.push({ ...e, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
  if (events.length > 200) events = events.slice(-200);
}

const riskChange = (before: RiskLevel | null, after: RiskLevel) =>
  before === after ? `risk stays ${after}` : `risk ${before ?? "none"} to ${after}`;

const label = (branchId: string, productId: string) =>
  `${getBranch(branchId)?.name ?? branchId}, ${getProduct(productId)?.name ?? productId}`;

/** Recompute one pair; log an event when the risk changed (or always when `force`). Returns the new forecast. */
function recalc(
  branchId: string,
  productId: string,
  reason: ForecastEventReason,
  opts: { shipmentId?: string; force?: boolean; describe: (before: RiskLevel | null, after: RiskLevel) => string },
) {
  const level = levels.get(key(branchId, productId));
  const forecast = computePair(branchId, productId, allShipments(), new Date());
  if (!level || !forecast) return null;
  const before = level.lastRisk;
  level.lastRisk = forecast.risk;
  if (opts.force || before !== forecast.risk) {
    pushEvent({
      branchId,
      productId,
      shipmentId: opts.shipmentId ?? null,
      reason,
      riskBefore: before,
      riskAfter: forecast.risk,
      message: opts.describe(before, forecast.risk),
    });
  }
  return forecast;
}

/** Shipment changes: stock on delivery, then recalculation. Delays and deliveries are always logged. */
function onShipmentChange({ type, shipment: s }: ShipmentChange) {
  if (seeding || !s.productId) return;
  const branch = getBranchByPlaceName(s.destination.name);
  if (!branch) return;
  const level = levels.get(key(branch.id, s.productId));
  if (!level) return;
  const where = label(branch.id, s.productId);

  if (type === "delivered") {
    level.onHand += s.quantityCases;
    recalc(branch.id, s.productId, "shipment_delivered", {
      shipmentId: s.id,
      force: true,
      describe: (b, a) => `${where}: shipment ${s.reference} delivered, +${s.quantityCases} cases, ${riskChange(b, a)}`,
    });
  } else if (type === "delayed") {
    recalc(branch.id, s.productId, "shipment_delayed", {
      shipmentId: s.id,
      force: true,
      describe: (b, a) => `${where}: shipment ${s.reference} delayed, ${riskChange(b, a)}`,
    });
  } else if (type === "created") {
    if (approving) return; // the approval logs its own event
    recalc(branch.id, s.productId, "shipment_created", {
      shipmentId: s.id,
      describe: (b, a) => `${where}: shipment ${s.reference} created, ${riskChange(b, a)}`,
    });
  } else {
    // departed, moved, resumed: the ETA changed; log only if the risk did
    recalc(branch.id, s.productId, "shipment_moved", {
      shipmentId: s.id,
      describe: (b, a) => `${where}: shipment ${s.reference} progressed, ${riskChange(b, a)}`,
    });
  }
  emit();
}

// ---- seeding ---------------------------------------------------------------

function seedInternal(): InventorySeedResult {
  seeding = true;
  const now = new Date();
  deleteRestockShipments();
  levels.clear();
  consumption.clear();
  approvals = [];
  events = [];

  for (const b of BRANCHES) {
    for (const p of PRODUCTS) {
      const history = buildConsumption(b.id, p.id, now);
      consumption.set(key(b.id, p.id), history);
      const onHand = Math.round(averageDailyDemand(history) * baselineCoverDays(b.id, p.id));
      levels.set(key(b.id, p.id), { onHand, lastRisk: null });
    }
  }

  for (const s of [SCENARIO.critical, SCENARIO.high, SCENARIO.watch]) {
    const avg = averageDailyDemand(consumption.get(key(s.branchId, s.productId))!);
    levels.get(key(s.branchId, s.productId))!.onHand = Math.max(1, Math.round(avg * s.coverDays));
  }

  // Delay-sensitive pair: a restock in transit arrives SCENARIO_MARGIN_HOURS before stock would run out.
  const d = SCENARIO.delaySensitive;
  const branch = getBranch(d.branchId)!;
  const product = getProduct(d.productId)!;
  const avg = averageDailyDemand(consumption.get(key(d.branchId, d.productId))!);
  const shipment = createShipmentInternal(
    {
      cargo: product.name,
      quantityCases: Math.max(10, Math.ceil((avg * TARGET_COVER_DAYS) / 10) * 10),
      origin: SUPPLY_HUB,
      destination: branchPlace(branch),
      productId: d.productId,
    },
    { inTransitAt: 0.1 },
  );
  const hoursToEta = (Date.parse(shipment.eta) - now.getTime()) / HOUR;
  levels.get(key(d.branchId, d.productId))!.onHand = Math.max(
    1,
    Math.round((avg * (hoursToEta + SCENARIO_MARGIN_HOURS)) / 24),
  );

  const shipments = allShipments();
  for (const b of BRANCHES) {
    for (const p of PRODUCTS) {
      const f = computePair(b.id, p.id, shipments, now)!;
      levels.get(key(b.id, p.id))!.lastRisk = f.risk;
      if (f.risk !== "ok") {
        pushEvent({
          branchId: b.id,
          productId: p.id,
          shipmentId: null,
          reason: "inventory_seeded",
          riskBefore: null,
          riskAfter: f.risk,
          message: `${label(b.id, p.id)}: ${f.risk} at seed`,
        });
      }
    }
  }

  seeding = false;
  announce();
  emit();
  return { items: levels.size, historyDays: HISTORY_DAYS, scenarioShipments: 1 };
}

// ---- reads -----------------------------------------------------------------

export function listForecasts(query: StockForecastQuery = {}): StockForecast[] {
  ensureLoaded();
  const parsed = stockForecastQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Invalid query", zodIssuesToFields(parsed.error));
  }
  return filterAndSortForecasts(computeAll().map(toForecast), parsed.data);
}

export function getForecastDetail(branchId: string, productId: string): StockForecastDetail | null {
  ensureLoaded();
  return computePair(branchId, productId, allShipments(), new Date());
}

export function getSummary(): InventorySummary {
  ensureLoaded();
  return summarizeForecasts(computeAll().map(toForecast));
}

export function listEvents(limit?: number): ForecastEvent[] {
  ensureLoaded();
  const parsed = eventsLimitSchema.safeParse(limit);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Limit must be a whole number from 1 to 100");
  }
  return events.slice(-parsed.data).reverse().map((e) => ({ ...e }));
}

export function listApprovals(): RestockApproval[] {
  ensureLoaded();
  return [...approvals].reverse().map((a) => ({ ...a }));
}

// ---- writes ----------------------------------------------------------------

export function approveRestock(input: ApproveRestockInput): RestockApproval {
  ensureLoaded();
  const parsed = approveRestockInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Check the highlighted fields", zodIssuesToFields(parsed.error));
  }
  const { branchId, productId, quantityCases } = parsed.data;
  const branch = getBranch(branchId)!;
  const product = getProduct(productId)!;

  const before = computePair(branchId, productId, allShipments(), new Date());
  if (!before?.recommendation) {
    throw new ApiClientError("CONFLICT", "Stock is already covered. Refresh to see the latest recommendation.");
  }

  approving = true;
  let shipment: Shipment;
  try {
    shipment = createShipment({
      cargo: product.name,
      quantityCases,
      origin: SUPPLY_HUB,
      destination: branchPlace(branch),
      productId,
    });
  } finally {
    approving = false;
  }

  const approval: RestockApproval = {
    id: crypto.randomUUID(),
    branchId,
    productId,
    quantityCases,
    recommendedQuantity: before.recommendation.quantityCases,
    shipmentId: shipment.id,
    shipmentReference: shipment.reference,
    approvedAt: new Date().toISOString(),
  };
  approvals.push(approval);

  recalc(branchId, productId, "restock_approved", {
    shipmentId: shipment.id,
    force: true,
    describe: (b, a) =>
      `${label(branchId, productId)}: restock approved, ${quantityCases} cases (${shipment.reference}), ${riskChange(b, a)}`,
  });
  emit();
  return { ...approval };
}

export function seed(): InventorySeedResult {
  ensureLoaded();
  return seedInternal();
}

export function demandSpike(input: DemandSpikeInput = {}): DemandSpikeResult {
  ensureLoaded();
  const parsed = demandSpikeInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiClientError("VALIDATION_ERROR", "Check the highlighted fields", zodIssuesToFields(parsed.error));
  }
  if (!levels.size) throw new ApiClientError("CONFLICT", "No inventory data yet. Seed inventory first.");

  const { multiplier } = parsed.data;
  let { branchId, productId } = parsed.data;
  if (!branchId || !productId) {
    const rows = computeAll();
    const healthy = rows.filter((r) => r.risk === "ok");
    const pool = healthy.length ? healthy : rows;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    branchId = pick.branchId;
    productId = pick.productId;
  }

  const history = consumption.get(key(branchId, productId))!;
  const previous = averageDailyDemand(history);
  for (let i = history.length - 3; i < history.length; i++) {
    history[i] = { ...history[i], quantity: Math.round(history[i].quantity * multiplier) };
  }
  const current = averageDailyDemand(history);

  recalc(branchId, productId, "demand_spike", {
    force: true,
    describe: (b, a) =>
      `${label(branchId!, productId!)}: demand up ${multiplier}x, ${riskChange(b, a)}`,
  });
  emit();
  return {
    branchId,
    productId,
    multiplier,
    previousAverageDailyDemand: round1(previous),
    averageDailyDemand: round1(current),
  };
}
