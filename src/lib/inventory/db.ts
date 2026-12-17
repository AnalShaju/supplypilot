import type { ForecastEvent, ForecastEventReason, RestockApproval, RiskLevel } from "@/types/inventory";

/** Row shapes of the Checkpoint 2 tables (snake_case). */
export interface LevelRow {
  branch_id: string;
  product_id: string;
  on_hand: number;
  last_risk: RiskLevel | null;
  approving_until: string | null;
  updated_at: string;
}

export interface ConsumptionRow {
  branch_id: string;
  product_id: string;
  day: string; // "YYYY-MM-DD"
  quantity: number;
}

export interface ApprovalRow {
  id: string;
  branch_id: string;
  product_id: string;
  quantity_cases: number;
  recommended_quantity: number;
  shipment_id: string;
  shipment_reference: string;
  approved_at: string;
}

export interface ForecastEventRow {
  id: string;
  seq: number;
  branch_id: string;
  product_id: string;
  shipment_id: string | null;
  reason: ForecastEventReason;
  risk_before: RiskLevel | null;
  risk_after: RiskLevel;
  message: string;
  created_at: string;
}

const iso = (value: string) => new Date(value).toISOString();

export const pairKey = (branchId: string, productId: string) => `${branchId}:${productId}`;

export const rowToApproval = (r: ApprovalRow): RestockApproval => ({
  id: r.id,
  branchId: r.branch_id,
  productId: r.product_id,
  quantityCases: r.quantity_cases,
  recommendedQuantity: r.recommended_quantity,
  shipmentId: r.shipment_id,
  shipmentReference: r.shipment_reference,
  approvedAt: iso(r.approved_at),
});

export const rowToForecastEvent = (r: ForecastEventRow): ForecastEvent => ({
  id: r.id,
  branchId: r.branch_id,
  productId: r.product_id,
  shipmentId: r.shipment_id,
  reason: r.reason,
  riskBefore: r.risk_before,
  riskAfter: r.risk_after,
  message: r.message,
  createdAt: iso(r.created_at),
});
