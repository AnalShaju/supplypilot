import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, readOptionalJson, route } from "@/lib/api/http";
import { delayShipment } from "@/lib/simulator/service";

/** POST /api/simulator/delay  body: { shipmentId?, minutes?: 15..480 } (default 60). Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await delayShipment(await readOptionalJson(request)));
});
