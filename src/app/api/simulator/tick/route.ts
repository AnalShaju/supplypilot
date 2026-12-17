import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, route } from "@/lib/api/http";
import { tickShipments } from "@/lib/simulator/service";

/** POST /api/simulator/tick: advances every active shipment one step. No body. Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await tickShipments());
});
