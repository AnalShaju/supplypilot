import type { NextRequest } from "next/server";
import { ok, okList, readJson, route } from "@/lib/api/http";
import { createShipment, listShipments } from "@/lib/shipments/service";

/** GET /api/shipments?search=&status=pending,delayed&sort=eta&order=asc&page=1&pageSize=20 */
export const GET = route(async (request: NextRequest) => {
  // Blank params (e.g. `search=`) mean "not set".
  const query = Object.fromEntries(
    [...request.nextUrl.searchParams].filter(([, value]) => value.trim() !== ""),
  );
  const { items, meta } = await listShipments(query);
  return okList(items, meta);
});

/** POST /api/shipments: body CreateShipmentInput, responds 201 with the new pending shipment. */
export const POST = route(async (request: Request) => {
  const shipment = await createShipment(await readJson(request));
  return ok(shipment, 201);
});
