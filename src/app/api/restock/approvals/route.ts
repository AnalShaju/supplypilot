import { ok, readJson, route } from "@/lib/api/http";
import { approveRestock, listApprovals } from "@/lib/inventory/service";

/** GET /api/restock/approvals, newest first. */
export const GET = route(async () => ok(await listApprovals()));

/**
 * POST /api/restock/approvals  body: { branchId, productId, quantityCases }
 * A person approves a restock: creates the shipment hub to branch. 201, or 409 when nothing
 * is recommended any more (this also stops a double approval).
 */
export const POST = route(async (request: Request) => {
  return ok(await approveRestock(await readJson(request)), 201);
});
