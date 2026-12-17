import type { Place } from "@/types/shipment";

/** Dunder Mifflin branches used for demo shipments and the create form. */
export const DEMO_BRANCHES: Place[] = [
  { name: "Scranton, PA", lat: 41.409, lng: -75.6624 },
  { name: "Utica, NY", lat: 43.1009, lng: -75.2327 },
  { name: "Nashua, NH", lat: 42.7654, lng: -71.4676 },
  { name: "Stamford, CT", lat: 41.0534, lng: -73.5387 },
  { name: "Albany, NY", lat: 42.6526, lng: -73.7562 },
  { name: "Buffalo, NY", lat: 42.8864, lng: -78.8784 },
  { name: "Akron, OH", lat: 41.0814, lng: -81.519 },
];

export const DEMO_CARGO = [
  "Copy paper, A4",
  "Copy paper, Letter",
  "Cardstock, 110 lb",
  "Envelopes, #10",
  "Recycled paper, Letter",
  "Legal pads",
];

export const DELAY_REASONS = [
  "Traffic congestion",
  "Weather",
  "Loading dock backlog",
  "Vehicle inspection",
];
