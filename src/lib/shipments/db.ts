import type { Shipment, ShipmentEvent, ShipmentEventType, ShipmentStatus } from "@/types/shipment";

/** Row shapes of public.shipments and public.shipment_events (snake_case). */
export interface ShipmentRow {
  id: string;
  reference: string;
  cargo: string;
  quantity_cases: number;
  status: ShipmentStatus;
  origin_name: string;
  origin_lat: number;
  origin_lng: number;
  destination_name: string;
  destination_lat: number;
  destination_lng: number;
  current_lat: number;
  current_lng: number;
  progress: number;
  delay_minutes: number;
  eta: string;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
  /** Added by the Checkpoint 2 migration (B9); absent before it is applied. */
  product_id?: string | null;
  destination_branch_id?: string | null;
}

export interface ShipmentEventRow {
  id: string;
  shipment_id: string;
  type: ShipmentEventType;
  status: ShipmentStatus;
  lat: number;
  lng: number;
  message: string;
  created_at: string;
}

/** Postgres returns timestamptz as "2026-12-17T10:00:00+00:00"; the API uses ISO with Z. */
export const iso = (value: string): string => new Date(value).toISOString();

export function rowToShipment(r: ShipmentRow): Shipment {
  return {
    id: r.id,
    reference: r.reference,
    cargo: r.cargo,
    quantityCases: r.quantity_cases,
    status: r.status,
    origin: { name: r.origin_name, lat: r.origin_lat, lng: r.origin_lng },
    destination: { name: r.destination_name, lat: r.destination_lat, lng: r.destination_lng },
    currentLocation: { lat: r.current_lat, lng: r.current_lng },
    progress: r.progress,
    delayMinutes: r.delay_minutes,
    eta: iso(r.eta),
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
    deliveredAt: r.delivered_at ? iso(r.delivered_at) : null,
    productId: r.product_id ?? null,
  };
}

export function rowToEvent(r: ShipmentEventRow): ShipmentEvent {
  return {
    id: r.id,
    shipmentId: r.shipment_id,
    type: r.type,
    status: r.status,
    location: { lat: r.lat, lng: r.lng },
    message: r.message,
    createdAt: iso(r.created_at),
  };
}
