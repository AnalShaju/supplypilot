import { requireSimulatorAccess } from "@/lib/api/guard";
import { ok, route } from "@/lib/api/http";
import { seedInventory } from "@/lib/inventory/service";

/** POST /api/simulator/inventory-seed: replaces all inventory data (idempotent). Needs the access code. */
export const POST = route(async (request: Request) => {
  requireSimulatorAccess(request);
  return ok(await seedInventory(), 201);
});
