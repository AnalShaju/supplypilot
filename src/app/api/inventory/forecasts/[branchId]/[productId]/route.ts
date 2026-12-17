import { fail, ok, route } from "@/lib/api/http";
import { getForecastDetail } from "@/lib/inventory/service";

/** GET /api/inventory/forecasts/:branchId/:productId, with history and projection. */
export const GET = route(
  async (_request: Request, ctx: RouteContext<"/api/inventory/forecasts/[branchId]/[productId]">) => {
    const { branchId, productId } = await ctx.params;
    const forecast = await getForecastDetail(branchId, productId);
    return forecast ? ok(forecast) : fail("NOT_FOUND", "No forecast for this branch and product");
  },
);
