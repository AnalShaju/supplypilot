import { ok, route } from "@/lib/api/http";
import { tickShipments } from "@/lib/simulator/service";

/** POST /api/simulator/tick: advances every active shipment one step. No body. */
export const POST = route(async () => ok(await tickShipments()));
