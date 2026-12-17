"use client";

import { PackagePlus } from "lucide-react";
import { useRestockRecommendations } from "@/hooks/inventory/use-restock-recommendations";
import { EtaText } from "@/components/shared/eta-text";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getBranch, getProduct } from "@/lib/inventory/catalog";
import { RiskBadge } from "./risk-badge";

const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export function RestockRecommendations() {
  const { data, isLoading, error, refetch } = useRestockRecommendations();

  return (
    <section aria-labelledby="recommendations-title" className="min-w-0 rounded-lg border bg-background">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <PackagePlus size={18} className="shrink-0 text-muted-foreground" aria-hidden />
          <h2 id="recommendations-title" className="font-semibold">Restock recommendations</h2>
        </div>
        <span className="text-xs text-muted-foreground">Demo inventory</span>
      </header>
      {isLoading ? (
        <div role="status" className="space-y-3 p-4 sm:p-5">
          <span className="sr-only">Loading restock recommendations…</span>
          <Skeleton className="h-5 w-44 max-w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm sm:p-5">
          <p>Could not load restock recommendations.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : !data?.length ? (
        <p role="status" className="p-4 text-sm text-muted-foreground sm:p-5">
          No restock recommendations right now. New recommendations will appear here as forecasts update.
        </p>
      ) : (
        <ol aria-label="Recommendations by risk and order deadline" className="divide-y">
          {data.map(({ branchId, productId, risk, onHand, daysOfCover, stockoutAt, recommendation }) => {
            if (!recommendation) return null;
            const branch = getBranch(branchId)?.name ?? branchId;
            const product = getProduct(productId)?.name ?? productId;
            return (
              <li key={JSON.stringify([branchId, productId])} className="space-y-3 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="min-w-0 text-sm font-semibold wrap-anywhere">{branch} · {product}</h3>
                  <RiskBadge risk={risk} />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm lg:grid-cols-[repeat(5,minmax(0,1fr))]">
                  <div>
                    <dt className="text-xs text-muted-foreground">On hand</dt>
                    <dd>{quantity.format(onHand)} cases</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Days of cover</dt>
                    <dd>{daysOfCover === null ? "No recorded demand" : quantity.format(daysOfCover)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Predicted stockout</dt>
                    <dd>{stockoutAt ? <EtaText eta={stockoutAt} /> : "None in 14 days"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Recommended quantity</dt>
                    <dd className="font-semibold">{quantity.format(recommendation.quantityCases)} cases</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Order by</dt>
                    <dd>{recommendation.orderNow ? <strong>Order now</strong> : <EtaText eta={recommendation.orderBy} />}</dd>
                  </div>
                </dl>
                <p className="border-t border-dashed pt-2 text-sm text-muted-foreground wrap-anywhere">{recommendation.reason}</p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
