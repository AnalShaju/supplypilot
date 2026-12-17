import { CircleCheck, Clock, TriangleAlert, Truck } from "lucide-react"
export const statuses = {
  pending: { label: "Pending", Icon: Clock, color: "var(--status-pending,var(--muted-foreground))" },
  in_transit: { label: "In transit", Icon: Truck, color: "var(--status-in-transit,var(--color-blue-600,#2563eb))" },
  delayed: { label: "Delayed", Icon: TriangleAlert, color: "var(--status-delayed,var(--color-amber-600,#d97706))" },
  delivered: { label: "Delivered", Icon: CircleCheck, color: "var(--status-delivered,var(--color-green-600,#16a34a))" },
}
