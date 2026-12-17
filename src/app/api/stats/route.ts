import { ok, route } from "@/lib/api/http";
import { getShipmentStats } from "@/lib/shipments/service";

/** GET /api/stats */
export const GET = route(async () => ok(await getShipmentStats()));
