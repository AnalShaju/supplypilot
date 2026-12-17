/**
 * Shared Checkpoint 2 types (inventory, forecast, restock). Owner: Person 1.
 * Changes need agreement from all three team members (see TASKS.md section 9.4).
 */
import type { ShipmentStatus } from "@/types/shipment";

export type RiskLevel = "ok" | "watch" | "high" | "critical";

export interface Branch {
  id: string;
  name: string;
  lat: number;
  lng: number;
}
// ids: "scranton" | "utica" | "nashua" | "stamford" | "albany" | "buffalo" | "akron"; name matches DEMO_BRANCHES
export interface Product {
  id: string;
  name: string;
}
// ids: "copy-a4" | "copy-letter" | "cardstock" | "envelopes" | "recycled-letter" | "legal-pads"; all counted in cases

export interface DailyConsumption {
  date: string; // "YYYY-MM-DD" (UTC)
  quantity: number; // cases used that day
  movingAverage7: number | null; // mean of this day and the 6 before; null for the first 6 days
}

export interface IncomingShipment {
  shipmentId: string;
  reference: string; // "DM-1012"
  quantityCases: number;
  status: ShipmentStatus;
  eta: string; // ISO 8601
  delayMinutes: number;
  arrivesBeforeStockout: boolean; // true when there is no stockout
}

export interface Recommendation {
  quantityCases: number;
  orderBy: string; // ISO 8601; equals "now" when orderNow
  orderNow: boolean;
  expectedArrival: string; // ISO 8601
  reason: string; // plain sentence written by the server
}

export interface StockForecast {
  branchId: string;
  productId: string;
  onHand: number;
  averageDailyDemand: number; // 7-day moving average, 1 decimal
  daysOfCover: number | null; // 1 decimal; null when demand is 0
  stockoutAt: string | null; // ISO 8601, first predicted zero stock within 14 days, counting incoming
  risk: RiskLevel;
  incoming: IncomingShipment[]; // soonest ETA first
  recommendation: Recommendation | null; // null when risk is "ok"
  asOf: string; // ISO 8601
}

export interface ProjectionPoint {
  date: string;
  projectedStock: number;
} // 15 points, day 0 to day 14

export interface StockForecastDetail extends StockForecast {
  history: DailyConsumption[]; // 30 items, oldest first
  projection: ProjectionPoint[];
}

export interface StockForecastQuery {
  branchId?: string;
  productId?: string;
  risk?: RiskLevel[]; // comma separated in the URL
  sort?: "risk" | "stockoutAt" | "daysOfCover"; // default "risk" (critical first, then soonest stockout)
}

export interface InventorySummary {
  totalItems: number; // branch × product pairs with inventory data; 0 when not seeded
  byRisk: Record<RiskLevel, number>;
  openRecommendations: number;
  recommendedQuantity: number; // sum of recommended cases
  nextStockout: { branchId: string; productId: string; at: string } | null;
}

export interface ApproveRestockInput {
  branchId: string;
  productId: string;
  quantityCases: number; // integer 1..10000, may differ from the recommendation
}

export interface RestockApproval {
  id: string;
  branchId: string;
  productId: string;
  quantityCases: number;
  recommendedQuantity: number;
  shipmentId: string;
  shipmentReference: string;
  approvedAt: string;
}

export type ForecastEventReason =
  | "shipment_created"
  | "shipment_delayed"
  | "shipment_delivered"
  | "shipment_moved"
  | "restock_approved"
  | "demand_spike"
  | "inventory_seeded";

export interface ForecastEvent {
  id: string;
  branchId: string;
  productId: string;
  shipmentId: string | null;
  reason: ForecastEventReason;
  riskBefore: RiskLevel | null; // null on the first calculation
  riskAfter: RiskLevel;
  message: string; // e.g. "Shipment DM-1012 delayed: risk ok to critical"
  createdAt: string;
}

export interface DemandSpikeInput {
  branchId?: string;
  productId?: string;
  multiplier?: number;
} // 1.5..5, default 2.5; ids both or neither
export interface DemandSpikeResult {
  branchId: string;
  productId: string;
  multiplier: number;
  previousAverageDailyDemand: number;
  averageDailyDemand: number;
}
export interface InventorySeedResult {
  items: number;
  historyDays: number;
  scenarioShipments: number;
}
