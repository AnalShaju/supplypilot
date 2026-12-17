import { ok, route } from "@/lib/api/http";
import { resetDemoData } from "@/lib/simulator/service";

/** POST /api/simulator/reset: deletes all demo data and restarts DM- numbering. */
export const POST = route(async () => ok(await resetDemoData()));
