import { ok, route } from "@/lib/api/http";
import { getSummary } from "@/lib/inventory/service";

/** GET /api/inventory/summary */
export const GET = route(async () => ok(await getSummary()));
