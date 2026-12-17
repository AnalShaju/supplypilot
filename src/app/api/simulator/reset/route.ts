import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, route } from "@/lib/api/http";
import { resetDemoData } from "@/lib/simulator/service";

/** POST /api/simulator/reset: deletes all demo data and restarts DM- numbering. Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await resetDemoData());
});
