import type { NextRequest } from "next/server";
import { ok, route } from "@/lib/api/http";
import { listEvents } from "@/lib/inventory/service";

/** GET /api/inventory/events?limit=20 (1..100), newest first. */
export const GET = route(async (request: NextRequest) => {
  const limit = request.nextUrl.searchParams.get("limit");
  return ok(await listEvents(limit === null || limit.trim() === "" ? undefined : limit));
});
