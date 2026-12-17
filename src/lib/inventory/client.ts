/**
 * Data-access layer for Checkpoint 2, used by the hooks and by the frontends' write actions.
 * Today it is backed by the in-memory fixture store. B14 swaps the bodies for real fetch calls to
 * /api/inventory and /api/restock; the exported signatures do not change.
 * Failures throw ApiClientError (extends Error; has `code` and optional `fields`).
 */
import * as store from "@/lib/inventory/fixture-store";
import { ApiClientError } from "@/lib/shipments/errors";
import type {
  ApproveRestockInput,
  DemandSpikeInput,
  DemandSpikeResult,
  ForecastEvent,
  InventorySeedResult,
  InventorySummary,
  RestockApproval,
  StockForecast,
  StockForecastDetail,
  StockForecastQuery,
} from "@/types/inventory";

export { ApiClientError };

// ---- reads (used by hooks) -------------------------------------------------
export const listStockForecasts = async (query?: StockForecastQuery): Promise<StockForecast[]> =>
  store.listForecasts(query);

export const getStockForecast = async (
  branchId: string,
  productId: string,
): Promise<StockForecastDetail | null> => store.getForecastDetail(branchId, productId);

export const getInventorySummary = async (): Promise<InventorySummary> => store.getSummary();

export const listForecastEvents = async (limit?: number): Promise<ForecastEvent[]> =>
  store.listEvents(limit);

export const listRestockApprovals = async (): Promise<RestockApproval[]> => store.listApprovals();

// ---- writes (used by pages) ------------------------------------------------
export const approveRestock = async (input: ApproveRestockInput): Promise<RestockApproval> =>
  store.approveRestock(input);

export const inventorySimulator = {
  seed: async (): Promise<InventorySeedResult> => store.seed(),
  demandSpike: async (opts?: DemandSpikeInput): Promise<DemandSpikeResult> =>
    store.demandSpike(opts),
};
