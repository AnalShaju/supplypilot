import { z } from "zod";
import { getBranchByPlaceName, isProductId } from "@/lib/inventory/catalog";
import type { ShipmentStatus } from "@/types/shipment";

export const shipmentStatusSchema = z.enum([
  "pending",
  "in_transit",
  "delayed",
  "delivered",
]);

const placeSchema = z.object({
  name: z.string().trim().min(1, "Enter a place name").max(80),
  lat: z.number().min(-90, "Latitude must be -90 to 90").max(90, "Latitude must be -90 to 90"),
  lng: z.number().min(-180, "Longitude must be -180 to 180").max(180, "Longitude must be -180 to 180"),
});

export const createShipmentInputSchema = z
  .object({
    cargo: z
      .string()
      .trim()
      .min(1, "Enter the cargo")
      .max(80, "Cargo must be 80 characters or fewer"),
    quantityCases: z
      .number("Enter the number of cases")
      .int("Quantity must be a whole number")
      .min(1, "Quantity must be at least 1")
      .max(10000, "Quantity must be 10,000 or fewer"),
    origin: placeSchema,
    destination: placeSchema,
    productId: z.string().refine(isProductId, "Unknown product").optional(),
  })
  .refine(
    (v) =>
      !(v.origin.lat === v.destination.lat && v.origin.lng === v.destination.lng),
    { path: ["destination"], message: "Destination must be different from the origin" },
  )
  // A restock shipment must go to a branch, otherwise delivery could not add stock anywhere.
  .refine((v) => !v.productId || getBranchByPlaceName(v.destination.name) !== undefined, {
    path: ["destination"],
    message: "A restock shipment must go to one of the branches",
  });

const statusList = z.preprocess(
  (v) =>
    typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v,
  z.array(shipmentStatusSchema).optional(),
);

/** Accepts both typed values and raw query-string values. */
export const shipmentListQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  status: statusList,
  sort: z.enum(["eta", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const seedBodySchema = z.object({
  count: z.number().int().min(1).max(20).default(8),
});

export const delayBodySchema = z.object({
  shipmentId: z.string().min(1).optional(),
  minutes: z.number().int().min(15).max(480).default(60),
});

/** First message per field, keyed by dotted path ("origin.name"). */
export function zodIssuesToFields(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!(key in fields)) fields[key] = issue.message;
  }
  return fields;
}

export const ALL_STATUSES: ShipmentStatus[] = [
  "pending",
  "in_transit",
  "delayed",
  "delivered",
];
