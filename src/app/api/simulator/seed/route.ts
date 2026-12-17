import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, readOptionalJson, route } from "@/lib/api/http";
import { seedShipments } from "@/lib/simulator/service";

/** POST /api/simulator/seed  body: { count?: 1..20 } (default 8), responds 201 { created }. Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await seedShipments(await readOptionalJson(request)), 201);
});
