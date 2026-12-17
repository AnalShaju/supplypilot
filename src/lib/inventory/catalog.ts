import { DEMO_BRANCHES, DEMO_CARGO } from "@/lib/simulator/demo-data";
import type { Place } from "@/types/shipment";
import type { Branch, Product } from "@/types/inventory";

/** Reference data lives in code, not in database tables (TASKS.md 9.1). */
const BRANCH_IDS = ["scranton", "utica", "nashua", "stamford", "albany", "buffalo", "akron"];
const PRODUCT_IDS = [
  "copy-a4",
  "copy-letter",
  "cardstock",
  "envelopes",
  "recycled-letter",
  "legal-pads",
];

// Order matches DEMO_BRANCHES and DEMO_CARGO.
export const BRANCHES: Branch[] = DEMO_BRANCHES.map((p, i) => ({ id: BRANCH_IDS[i], ...p }));
export const PRODUCTS: Product[] = DEMO_CARGO.slice(0, PRODUCT_IDS.length).map((name, i) => ({
  id: PRODUCT_IDS[i],
  name,
}));

/** Every restock shipment starts here. Its coordinates differ from every branch. */
export const SUPPLY_HUB: Place = {
  name: "Central Warehouse, Wilkes-Barre, PA",
  lat: 41.2459,
  lng: -75.8811,
};

export const getBranch = (id: string): Branch | undefined => BRANCHES.find((b) => b.id === id);
export const getProduct = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const isBranchId = (id: string) => BRANCHES.some((b) => b.id === id);
export const isProductId = (id: string) => PRODUCTS.some((p) => p.id === id);

/** The branch whose name equals a shipment destination name, if any. */
export const getBranchByPlaceName = (name: string): Branch | undefined =>
  BRANCHES.find((b) => b.name === name);

export const branchPlace = (b: Branch): Place => ({ name: b.name, lat: b.lat, lng: b.lng });
