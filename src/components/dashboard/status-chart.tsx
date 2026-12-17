"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { statuses, type Status } from "@/components/shared/status-badge";

export function StatusChart({ counts }: { counts: Record<Status, number> }) {
  const rows = (Object.keys(statuses) as Status[]).map(status => ({
    label: statuses[status].label,
    shipments: counts[status],
    fill: `var(--status-${status.replace("_", "-")})`,
  }));

  return (
    <figure className="min-w-0 rounded-lg border p-5">
      <figcaption className="mb-5 font-semibold">Shipments by status</figcaption>
      <ChartContainer className="h-48 w-full" config={{ shipments: { label: "Shipments" } }}>
        <BarChart data={rows} layout="vertical" accessibilityLayer>
          <XAxis type="number" allowDecimals={false} />
          <YAxis type="category" dataKey="label" width={72} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar dataKey="shipments" barSize={15} />
        </BarChart>
      </ChartContainer>
    </figure>
  );
}
