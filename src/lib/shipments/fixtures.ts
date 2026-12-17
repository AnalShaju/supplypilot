import { DEMO_BRANCHES, DEMO_CARGO } from "@/lib/simulator/demo-data";
import { computeEta, interpolate } from "@/lib/shipments/eta";
import type {
  Place,
  Shipment,
  ShipmentEvent,
  ShipmentEventType,
  ShipmentStatus,
} from "@/types/shipment";

const MINUTE = 60_000;
const HOUR = 3_600_000;

export const findBranch = (prefix: string): Place => {
  const place = DEMO_BRANCHES.find((p) => p.name.startsWith(prefix));
  if (!place) throw new Error(`Unknown demo branch: ${prefix}`);
  return place;
};

export function makeEvent(
  shipment: Shipment,
  type: ShipmentEventType,
  message: string,
  at: Date,
): ShipmentEvent {
  return {
    id: crypto.randomUUID(),
    shipmentId: shipment.id,
    type,
    status: shipment.status,
    location: { ...shipment.currentLocation },
    message,
    createdAt: at.toISOString(),
  };
}

interface Seed {
  from: string;
  to: string;
  cargo: number;
  qty: number;
  status: ShipmentStatus;
  progress: number;
  delay: number;
  hoursAgo: number;
}

// Deterministic demo set: every status, some late deliveries, spread over 7 days.
const SEEDS: Seed[] = [
  { from: "Scranton", to: "Buffalo", cargo: 0, qty: 120, status: "in_transit", progress: 0.45, delay: 0, hoursAgo: 20 },
  { from: "Scranton", to: "Albany", cargo: 1, qty: 80, status: "delivered", progress: 1, delay: 0, hoursAgo: 120 },
  { from: "Utica", to: "Nashua", cargo: 2, qty: 40, status: "delayed", progress: 0.3, delay: 90, hoursAgo: 30 },
  { from: "Albany", to: "Stamford", cargo: 3, qty: 200, status: "pending", progress: 0, delay: 0, hoursAgo: 1 },
  { from: "Buffalo", to: "Akron", cargo: 0, qty: 60, status: "in_transit", progress: 0.7, delay: 0, hoursAgo: 10 },
  { from: "Stamford", to: "Scranton", cargo: 4, qty: 150, status: "delivered", progress: 1, delay: 45, hoursAgo: 70 },
  { from: "Akron", to: "Utica", cargo: 5, qty: 30, status: "in_transit", progress: 0.15, delay: 0, hoursAgo: 5 },
  { from: "Nashua", to: "Scranton", cargo: 1, qty: 90, status: "delayed", progress: 0.6, delay: 45, hoursAgo: 48 },
  { from: "Utica", to: "Scranton", cargo: 2, qty: 70, status: "delivered", progress: 1, delay: 0, hoursAgo: 150 },
];

export function buildFixtures(now = new Date()): {
  shipments: Shipment[];
  events: ShipmentEvent[];
} {
  const shipments: Shipment[] = [];
  const events: ShipmentEvent[] = [];

  SEEDS.forEach((seed, i) => {
    const origin = findBranch(seed.from);
    const destination = findBranch(seed.to);
    const createdAt = new Date(now.getTime() - seed.hoursAgo * HOUR);

    const shipment: Shipment = {
      id: crypto.randomUUID(),
      reference: `DM-${1001 + i}`,
      cargo: DEMO_CARGO[seed.cargo],
      quantityCases: seed.qty,
      status: "pending",
      origin,
      destination,
      currentLocation: { lat: origin.lat, lng: origin.lng },
      progress: 0,
      delayMinutes: 0,
      eta: createdAt.toISOString(),
      createdAt: createdAt.toISOString(),
      updatedAt: createdAt.toISOString(),
      deliveredAt: null,
      productId: null,
    };

    let t = createdAt.getTime();
    const log: ShipmentEvent[] = [
      makeEvent(shipment, "created", `Shipment ${shipment.reference} created`, new Date(t)),
    ];

    if (seed.status !== "pending") {
      t += 30 * MINUTE;
      shipment.status = "in_transit";
      log.push(makeEvent(shipment, "departed", `Departed ${origin.name}`, new Date(t)));

      for (let step = 0.2; step < seed.progress; step += 0.2) {
        t += 25 * MINUTE;
        shipment.progress = step;
        shipment.currentLocation = interpolate(origin, destination, step);
        log.push(
          makeEvent(shipment, "moved", `In transit, ${Math.round(step * 100)}% of route covered`, new Date(t)),
        );
      }

      shipment.progress = seed.progress;
      shipment.currentLocation = interpolate(origin, destination, seed.progress);

      if (seed.delay > 0) {
        t += 25 * MINUTE;
        shipment.status = "delayed";
        shipment.delayMinutes = seed.delay;
        log.push(makeEvent(shipment, "delayed", `Delayed ${seed.delay} min`, new Date(t)));
        if (seed.status !== "delayed") {
          t += 25 * MINUTE;
          shipment.status = "in_transit";
          log.push(makeEvent(shipment, "resumed", "Back on route", new Date(t)));
        }
      }

      if (seed.status === "delivered") {
        t += 25 * MINUTE;
        shipment.status = "delivered";
        shipment.deliveredAt = new Date(t).toISOString();
        log.push(makeEvent(shipment, "delivered", `Delivered to ${destination.name}`, new Date(t)));
      }
      shipment.status = seed.status;
    }

    shipment.updatedAt = new Date(t).toISOString();
    shipment.eta =
      seed.status === "delivered"
        ? shipment.deliveredAt!
        : computeEta({
            origin,
            destination,
            progress: shipment.progress,
            delayMinutes: shipment.delayMinutes,
            now,
          }).toISOString();

    shipments.push(shipment);
    events.push(...log);
  });

  return { shipments, events };
}
