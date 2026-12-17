import type { Shipment, ShipmentStats, ShipmentStatus } from "@/types/shipment";

const day = (d: Date) => d.toISOString().slice(0, 10); // UTC "YYYY-MM-DD"

/** The fields stats need, so GET /api/stats can select only these columns. */
export type StatsInput = Pick<Shipment, "status" | "delayMinutes" | "createdAt" | "deliveredAt">;

/** Pure stats from a list of shipments. Used by the fixtures and by GET /api/stats. */
export function computeStats(shipments: StatsInput[], now = new Date()): ShipmentStats {
  const byStatus: Record<ShipmentStatus, number> = {
    pending: 0,
    in_transit: 0,
    delayed: 0,
    delivered: 0,
  };
  for (const s of shipments) byStatus[s.status] += 1;

  const delivered = shipments.filter((s) => s.status === "delivered");
  const onTime = delivered.filter((s) => s.delayMinutes === 0).length;
  const everDelayed = shipments.filter((s) => s.delayMinutes > 0);
  const avgDelayMinutes = everDelayed.length
    ? Math.round(everDelayed.reduce((sum, s) => sum + s.delayMinutes, 0) / everDelayed.length)
    : 0;

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getTime() - (6 - i) * 86_400_000);
    return { date: day(d), created: 0, delivered: 0 };
  });
  for (const s of shipments) {
    const created = last7Days.find((d) => d.date === s.createdAt.slice(0, 10));
    if (created) created.created += 1;
    if (s.deliveredAt) {
      const done = last7Days.find((d) => d.date === s.deliveredAt!.slice(0, 10));
      if (done) done.delivered += 1;
    }
  }

  return {
    total: shipments.length,
    active: byStatus.pending + byStatus.in_transit + byStatus.delayed,
    byStatus,
    onTimeRate: delivered.length ? onTime / delivered.length : null,
    avgDelayMinutes,
    last7Days,
  };
}
