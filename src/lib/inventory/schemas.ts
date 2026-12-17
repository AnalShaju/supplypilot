import { z } from "zod";
import { isBranchId, isProductId } from "@/lib/inventory/catalog";

export const riskLevelSchema = z.enum(["ok", "watch", "high", "critical"]);

const branchIdSchema = z.string().refine(isBranchId, "Unknown branch");
const productIdSchema = z.string().refine(isProductId, "Unknown product");

export const approveRestockInputSchema = z.object({
  branchId: branchIdSchema,
  productId: productIdSchema,
  quantityCases: z
    .number("Enter the number of cases")
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10000, "Quantity must be 10,000 or fewer"),
});

/** Accepts typed values and raw query-string values (risk as a comma separated list). */
export const stockForecastQuerySchema = z.object({
  branchId: branchIdSchema.optional(),
  productId: productIdSchema.optional(),
  risk: z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").map((x) => x.trim()).filter(Boolean) : v),
    z.array(riskLevelSchema).optional(),
  ),
  sort: z.enum(["risk", "stockoutAt", "daysOfCover"]).default("risk"),
});

export const demandSpikeInputSchema = z
  .object({
    branchId: branchIdSchema.optional(),
    productId: productIdSchema.optional(),
    multiplier: z
      .number("Multiplier must be a number")
      .min(1.5, "Multiplier must be 1.5 to 5")
      .max(5, "Multiplier must be 1.5 to 5")
      .default(2.5),
  })
  .refine((v) => (v.branchId === undefined) === (v.productId === undefined), {
    path: ["productId"],
    message: "Give both a branch and a product, or neither",
  });

export const eventsLimitSchema = z.coerce.number().int().min(1).max(100).default(20);
