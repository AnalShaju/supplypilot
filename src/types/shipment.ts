export type ShipmentStatus = "pending" | "in_transit" | "delayed" | "delivered";
export type ShipmentEventType =
  "created" | "departed" | "moved" | "delayed" | "resumed" | "delivered";

export interface GeoPoint { lat: number; lng: number }
export interface Place extends GeoPoint { name: string }

export interface Shipment {
  id: string;                 // uuid
  reference: string;          // "DM-1001", server generated
  cargo: string;              // e.g. "Copy paper, A4"
  quantityCases: number;
  status: ShipmentStatus;
  origin: Place;
  destination: Place;
  currentLocation: GeoPoint;  // equals origin while pending
  progress: number;           // 0..1
  delayMinutes: number;       // total delay so far, >= 0
  eta: string;                // ISO 8601, server computed
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
}

export interface ShipmentEvent {
  id: string;
  shipmentId: string;
  type: ShipmentEventType;
  status: ShipmentStatus;
  location: GeoPoint;
  message: string;            // human readable, e.g. "Delayed 60 min: traffic"
  createdAt: string;
}

export interface CreateShipmentInput {
  cargo: string;              // 1..80 chars
  quantityCases: number;      // integer 1..10000
  origin: Place;              // lat -90..90, lng -180..180, must differ from destination
  destination: Place;
}

export interface ShipmentListQuery {
  search?: string;                        // matches reference, origin name, destination name
  status?: ShipmentStatus[];              // sent as comma separated list
  sort?: "eta" | "createdAt";             // default "createdAt"
  order?: "asc" | "desc";                 // default "desc"
  page?: number;                          // default 1
  pageSize?: number;                      // default 20, max 100
}

export interface ShipmentStats {
  total: number;
  active: number;                         // pending + in_transit + delayed
  byStatus: Record<ShipmentStatus, number>;
  onTimeRate: number | null;              // delivered with delayMinutes = 0, 0..1; null if none delivered
  avgDelayMinutes: number;
  last7Days: { date: string; created: number; delivered: number }[]; // "YYYY-MM-DD", oldest first, always 7 items
}

export interface ListMeta { total: number; page: number; pageSize: number }
export interface ApiError { error: { code: ErrorCode; message: string; fields?: Record<string, string> } }
export type ErrorCode = "VALIDATION_ERROR" | "NOT_FOUND" | "CONFLICT" | "INTERNAL";

