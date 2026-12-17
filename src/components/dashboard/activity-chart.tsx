"use client";
import { AreaChart, Area, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useSyncExternalStore } from "react";
const subscribe = () => () => {};
export function ActivityChart({ days }: { days: {date: string; created: number; delivered: number}[] }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <figure className="rounded-lg border p-5"><figcaption className="font-semibold">Shipment activity</figcaption><table className="mt-4 w-full text-left text-xs"><thead><tr><th>Date</th><th>Created</th><th>Delivered</th></tr></thead><tbody>{days.map(day => <tr key={day.date}><td>{day.date}</td><td>{day.created}</td><td>{day.delivered}</td></tr>)}</tbody></table></figure>;
  return <figure className="min-w-0 rounded-lg border p-5"><figcaption className="font-semibold">Shipment activity</figcaption><p className="mb-5 text-sm text-muted-foreground">Created and delivered over seven days</p><ChartContainer className="h-48 w-full" config={{created:{label:"Created",color:"var(--chart-1)"},delivered:{label:"Delivered",color:"var(--chart-4)"}}}><AreaChart data={days} accessibilityLayer><CartesianGrid vertical={false}/><XAxis dataKey="date" tickFormatter={v=>String(v).slice(5)}/><YAxis allowDecimals={false} width={28}/><ChartTooltip content={<ChartTooltipContent/>}/><Area type="linear" fillOpacity={0.12} dataKey="created" stroke="var(--color-created)" fill="var(--color-created)"/><Area type="linear" fillOpacity={0.12} dataKey="delivered" strokeDasharray="5 3" stroke="var(--color-delivered)" fill="var(--color-delivered)"/></AreaChart></ChartContainer><p className="text-xs">■ Created　<span className="text-muted-foreground">▧ Delivered</span></p></figure>;
}
