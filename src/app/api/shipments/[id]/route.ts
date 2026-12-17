import { fail, ok, route } from "@/lib/api/http";
import { getShipment } from "@/lib/shipments/service";

/** GET /api/shipments/:id */
export const GET = route(async (_request: Request, ctx: RouteContext<"/api/shipments/[id]">) => {
  const { id } = await ctx.params;
  const shipment = await getShipment(id);
  return shipment ? ok(shipment) : fail("NOT_FOUND", "Shipment not found");
});
