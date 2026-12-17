import type { NextRequest } from "next/server";
import { ok, route } from "@/lib/api/http";
import { listForecasts } from "@/lib/inventory/service";

/** GET /api/inventory/forecasts?branchId=&productId=&risk=critical,high&sort=risk|stockoutAt|daysOfCover */
export const GET = route(async (request: NextRequest) => {
  // Blank params (e.g. `risk=`) mean "not set".
  const query = Object.fromEntries(
    [...request.nextUrl.searchParams].filter(([, value]) => value.trim() !== ""),
  );
  return ok(await listForecasts(query));
});
