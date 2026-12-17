import { ok, readOptionalJson, route } from "@/lib/api/http";
import { delayShipment } from "@/lib/simulator/service";

/** POST /api/simulator/delay  body: { shipmentId?, minutes?: 15..480 } (default 60). */
export const POST = route(async (request: Request) => {
  return ok(await delayShipment(await readOptionalJson(request)));
});
