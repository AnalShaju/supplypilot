/**
 * Pure forecast, risk and recommendation logic (TASKS.md 9.2). No I/O, no clock:
 * the caller passes `now`. Used by the fixtures today and by the API later.
 */
import { AVERAGE_SPEED_KMH, distanceKm } from "@/lib/shipments/eta";
import { SUPPLY_HUB } from "@/lib/inventory/catalog";
import type {
  Branch,
  DailyConsumption,
  IncomingShipment,
  ProjectionPoint,
  Recommendation,
  RiskLevel,
  StockForecastDetail,
} from "@/types/inventory";
import type { ShipmentStatus } from "@/types/shipment";

// ---- constants: change them here only --------------------------------------
export const HISTORY_DAYS = 30;
export const MA_WINDOW = 7;
export const HORIZON_DAYS = 14;
export const TARGET_COVER_DAYS = 14;
export const SAFETY_HOURS = 24;
export const CRITICAL_WITHIN_HOURS = 48;
export const HIGH_WITHIN_HOURS = 120;
export const MIN_ORDER_CASES = 10;
export const MAX_ORDER_CASES = 10_000;
export const ORDER_ROUNDING = 10;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const round1 = (n: number) => Math.round(n * 10) / 10;
const utcDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// ---- demand ----------------------------------------------------------------
export interface ConsumptionDay {
  date: string;
  quantity: number;
}

/** 7-day moving average at each day; null until 7 days exist. One decimal. */
export function withMovingAverage(days: ConsumptionDay[]): DailyConsumption[] {
  return days.map((d, i) => {
    if (i < MA_WINDOW - 1) return { ...d, movingAverage7: null };
    const window = days.slice(i - MA_WINDOW + 1, i + 1);
    const mean = window.reduce((s, x) => s + x.quantity, 0) / MA_WINDOW;
    return { ...d, movingAverage7: round1(mean) };
  });
}

/** Mean of the last 7 days (the latest value of the moving average), unrounded. */
export function averageDailyDemand(days: ConsumptionDay[]): number {
  const window = days.slice(-MA_WINDOW);
  if (!window.length) return 0;
  return window.reduce((s, x) => s + x.quantity, 0) / window.length;
}

/** Hours for a restock to travel from the supply hub to a branch (same ETA basis as shipments). */
export function transitHoursToBranch(branch: Pick<Branch, "lat" | "lng">): number {
  return distanceKm(SUPPLY_HUB, branch) / AVERAGE_SPEED_KMH;
}

// ---- risk ------------------------------------------------------------------
export const RISK_RANK: Record<RiskLevel, number> = { ok: 0, watch: 1, high: 2, critical: 3 };

export function riskFromHours(hoursUntilStockout: number | null): RiskLevel {
  if (hoursUntilStockout === null) return "ok";
  if (hoursUntilStockout <= CRITICAL_WITHIN_HOURS) return "critical";
  if (hoursUntilStockout <= HIGH_WITHIN_HOURS) return "high";
  return "watch";
}

// ---- timeline --------------------------------------------------------------
export interface IncomingInput {
  shipmentId: string;
  reference: string;
  quantityCases: number;
  status: ShipmentStatus;
  eta: string; // ISO
  delayMinutes: number;
}

export interface ForecastInput {
  branchId: string;
  productId: string;
  onHand: number;
  consumption: ConsumptionDay[]; // oldest first
  incoming: IncomingInput[]; // only undelivered shipments for this branch and product
  transitHours: number;
  now: Date;
}

interface Knot {
  t: number; // ms
  stock: number; // stock just after any arrival at t
}

/** Stock timeline as knots: start, then one per arrival within the horizon. Between knots stock falls linearly. */
function buildKnots(onHand: number, ratePerMs: number, arrivals: { t: number; qty: number }[], now: number): Knot[] {
  const knots: Knot[] = [{ t: now, stock: onHand }];
  const end = now + HORIZON_DAYS * DAY;
  for (const a of arrivals) {
    if (a.t > end) break;
    const prev = knots[knots.length - 1];
    const before = Math.max(0, prev.stock - ratePerMs * (a.t - prev.t));
    knots.push({ t: a.t, stock: before + a.qty });
  }
  return knots;
}

function stockAt(knots: Knot[], ratePerMs: number, t: number): number {
  let k = knots[0];
  for (const knot of knots) if (knot.t <= t) k = knot;
  return Math.max(0, k.stock - ratePerMs * (t - k.t));
}

/** First moment stock reaches 0 within the horizon, counting arrivals. An arrival at the exact moment of zero counts as covered. */
function findStockout(knots: Knot[], ratePerMs: number, now: number): number | null {
  if (ratePerMs <= 0) return null;
  const end = now + HORIZON_DAYS * DAY;
  for (let i = 0; i < knots.length; i++) {
    const k = knots[i];
    const zeroAt = k.t + k.stock / ratePerMs;
    const last = i === knots.length - 1;
    const nextT = last ? end : knots[i + 1].t;
    if (last ? zeroAt <= nextT : zeroAt < nextT) return Math.round(zeroAt);
  }
  return null;
}

// ---- recommendation text ---------------------------------------------------
function describeHours(h: number): string {
  if (h < 1) return "less than an hour";
  if (h < 48) return `${Math.round(h)} hours`;
  return `${round1(h / 24)} days`;
}

function recommend(args: {
  avg: number;
  stockoutMs: number;
  now: number;
  transitHours: number;
  knots: Knot[];
  ratePerMs: number;
  incoming: IncomingShipment[];
}): Recommendation {
  const transitMs = args.transitHours * HOUR;
  let orderBy = args.stockoutMs - transitMs - SAFETY_HOURS * HOUR;
  const orderNow = orderBy <= args.now;
  if (orderNow) orderBy = args.now;
  const expectedArrival = orderBy + transitMs;

  const projected = stockAt(args.knots, args.ratePerMs, expectedArrival);
  const needed = args.avg * TARGET_COVER_DAYS - projected;
  const quantity = Math.min(
    MAX_ORDER_CASES,
    Math.max(MIN_ORDER_CASES, Math.ceil(needed / ORDER_ROUNDING) * ORDER_ROUNDING),
  );

  const hoursToStockout = Math.max(0, (args.stockoutMs - args.now) / HOUR);
  const late = args.incoming.find((i) => !i.arrivesBeforeStockout);
  const cause = late
    ? `${late.reference} ${late.status === "delayed" || late.delayMinutes > 0 ? "is delayed and " : ""}arrives after that.`
    : args.incoming.length
      ? "Incoming shipments are not enough."
      : "No shipment is on the way.";
  const action = orderNow
    ? `Order now; it would arrive in about ${describeHours(args.transitHours)}.`
    : `Order within ${describeHours((orderBy - args.now) / HOUR)} so it arrives in time.`;

  return {
    quantityCases: quantity,
    orderBy: new Date(orderBy).toISOString(),
    orderNow,
    expectedArrival: new Date(expectedArrival).toISOString(),
    reason: `Predicted to run out in ${describeHours(hoursToStockout)}. ${cause} ${action}`,
  };
}

// ---- main ------------------------------------------------------------------
export function computeForecast(input: ForecastInput): StockForecastDetail {
  const now = input.now.getTime();
  const avg = averageDailyDemand(input.consumption);
  const ratePerMs = avg / DAY;

  const arrivals = input.incoming
    .map((i) => ({ t: Math.max(now, Date.parse(i.eta)), qty: i.quantityCases }))
    .sort((a, b) => a.t - b.t);
  const knots = buildKnots(input.onHand, ratePerMs, arrivals, now);
  const stockoutMs = findStockout(knots, ratePerMs, now);
  const risk = riskFromHours(stockoutMs === null ? null : (stockoutMs - now) / HOUR);

  const incoming: IncomingShipment[] = [...input.incoming]
    .sort((a, b) => Date.parse(a.eta) - Date.parse(b.eta))
    .map((i) => ({
      shipmentId: i.shipmentId,
      reference: i.reference,
      quantityCases: i.quantityCases,
      status: i.status,
      eta: i.eta,
      delayMinutes: i.delayMinutes,
      arrivesBeforeStockout: stockoutMs === null || Date.parse(i.eta) <= stockoutMs,
    }));

  const projection: ProjectionPoint[] = Array.from({ length: HORIZON_DAYS + 1 }, (_, k) => {
    const t = now + k * DAY;
    return { date: utcDate(t), projectedStock: Math.round(stockAt(knots, ratePerMs, t)) };
  });

  const recommendation =
    risk !== "ok" && avg > 0 && stockoutMs !== null
      ? recommend({ avg, stockoutMs, now, transitHours: input.transitHours, knots, ratePerMs, incoming })
      : null;

  return {
    branchId: input.branchId,
    productId: input.productId,
    onHand: input.onHand,
    averageDailyDemand: round1(avg),
    daysOfCover: avg > 0 ? round1(input.onHand / avg) : null,
    stockoutAt: stockoutMs === null ? null : new Date(stockoutMs).toISOString(),
    risk,
    incoming,
    recommendation,
    asOf: input.now.toISOString(),
    history: withMovingAverage(input.consumption),
    projection,
  };
}
