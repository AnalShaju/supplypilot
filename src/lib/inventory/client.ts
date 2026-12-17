/**
 * Data-access layer for Checkpoint 2, used by the hooks and by the frontends' write actions.
 * Calls the real API (/api/inventory, /api/restock, /api/simulator); with
 * NEXT_PUBLIC_DATA_SOURCE=fixtures it uses the in-memory fixture store instead. The exported
 * signatures are the same in both modes.
 * Failures throw ApiClientError (extends Error; has `code` and optional `fields`).
 */
import { apiRequest, toQuery } from "@/lib/api/fetcher";
import { USE_FIXTURES } from "@/lib/data-source";
import * as store from "@/lib/inventory/fixture-store";
import { ApiClientError } from "@/lib/shipments/errors";
import { simulatorHeaders } from "@/lib/simulator/access";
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
export const listStockForecasts = async (query: StockForecastQuery = {}): Promise<StockForecast[]> =>
  USE_FIXTURES
    ? store.listForecasts(query)
    : (
        await apiRequest<StockForecast[]>(
          `/api/inventory/forecasts${toQuery({
            branchId: query.branchId,
            productId: query.productId,
            risk: query.risk,
            sort: query.sort,
          })}`,
        )
      ).data;

export const getStockForecast = async (
  branchId: string,
  productId: string,
): Promise<StockForecastDetail | null> => {
  if (USE_FIXTURES) return store.getForecastDetail(branchId, productId);
  try {
    return (
      await apiRequest<StockForecastDetail>(
        `/api/inventory/forecasts/${encodeURIComponent(branchId)}/${encodeURIComponent(productId)}`,
      )
    ).data;
  } catch (error) {
    if (error instanceof ApiClientError && error.code === "NOT_FOUND") return null;
    throw error;
  }
};

export const getInventorySummary = async (): Promise<InventorySummary> =>
  USE_FIXTURES ? store.getSummary() : (await apiRequest<InventorySummary>("/api/inventory/summary")).data;

export const listForecastEvents = async (limit?: number): Promise<ForecastEvent[]> =>
  USE_FIXTURES
    ? store.listEvents(limit)
    : (await apiRequest<ForecastEvent[]>(`/api/inventory/events${toQuery({ limit })}`)).data;

export const listRestockApprovals = async (): Promise<RestockApproval[]> =>
  USE_FIXTURES ? store.listApprovals() : (await apiRequest<RestockApproval[]>("/api/restock/approvals")).data;

// ---- writes (used by pages) ------------------------------------------------
export const approveRestock = async (input: ApproveRestockInput): Promise<RestockApproval> =>
  USE_FIXTURES
    ? store.approveRestock(input)
    : (await apiRequest<RestockApproval>("/api/restock/approvals", { method: "POST", body: input })).data;

const simulate = async <T>(path: string, body?: unknown): Promise<T> =>
  (await apiRequest<T>(path, { method: "POST", body, headers: simulatorHeaders() })).data;

export const inventorySimulator = {
  seed: async (): Promise<InventorySeedResult> =>
    USE_FIXTURES ? store.seed() : simulate("/api/simulator/inventory-seed"),
  demandSpike: async (opts?: DemandSpikeInput): Promise<DemandSpikeResult> =>
    USE_FIXTURES ? store.demandSpike(opts) : simulate("/api/simulator/demand-spike", opts),
};
