import type { GeoPoint } from "@/types/shipment";

/** Average road speed used for every ETA, in km/h. */
export const AVERAGE_SPEED_KMH = 80;

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km (haversine). */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Straight-line interpolation between two points, progress 0..1. */
export function interpolate(a: GeoPoint, b: GeoPoint, progress: number): GeoPoint {
  const t = Math.min(1, Math.max(0, progress));
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

/** eta = now + remaining travel time + accumulated delay. Server-side only. */
export function computeEta(args: {
  origin: GeoPoint;
  destination: GeoPoint;
  progress: number;
  delayMinutes: number;
  now?: Date;
}): Date {
  const now = args.now ?? new Date();
  const remainingKm =
    distanceKm(args.origin, args.destination) * (1 - Math.min(1, Math.max(0, args.progress)));
  const travelMs = (remainingKm / AVERAGE_SPEED_KMH) * 3_600_000;
  return new Date(now.getTime() + travelMs + args.delayMinutes * 60_000);
}
