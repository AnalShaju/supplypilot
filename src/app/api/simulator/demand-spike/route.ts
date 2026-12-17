import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, readOptionalJson, route } from "@/lib/api/http";
import { demandSpike } from "@/lib/inventory/service";

/** POST /api/simulator/demand-spike  body: { branchId?, productId?, multiplier?: 1.5..5 }. Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await demandSpike(await readOptionalJson(request)));
});
