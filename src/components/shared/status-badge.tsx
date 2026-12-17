import { Clock, Truck, TriangleAlert, CircleCheck } from "lucide-react";
export const statuses = {
  pending: { label: "Pending", icon: Clock, style: "bg-status-pending-surface text-status-pending-foreground" },
  in_transit: { label: "In transit", icon: Truck, style: "bg-status-in-transit-surface text-status-in-transit-foreground" },
  delayed: { label: "Delayed", icon: TriangleAlert, style: "bg-status-delayed-surface text-status-delayed-foreground" },
  delivered: { label: "Delivered", icon: CircleCheck, style: "bg-status-delivered-surface text-status-delivered-foreground" },
};
export type Status = keyof typeof statuses;
export function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon, style } = statuses[status];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${style}`}><Icon size={14} aria-hidden />{label}</span>;
}
