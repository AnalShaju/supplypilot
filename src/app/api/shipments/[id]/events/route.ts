import { fail, ok, route } from "@/lib/api/http";
import { getShipmentEvents } from "@/lib/shipments/service";

/** GET /api/shipments/:id/events, newest first. */
export const GET = route(
  async (_request: Request, ctx: RouteContext<"/api/shipments/[id]/events">) => {
    const { id } = await ctx.params;
    const events = await getShipmentEvents(id);
    return events ? ok(events) : fail("NOT_FOUND", "Shipment not found");
  },
);
