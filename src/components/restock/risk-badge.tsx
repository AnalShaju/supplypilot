import { CircleCheck, Eye, OctagonAlert, TriangleAlert } from "lucide-react";
import type { RiskLevel } from "@/types/inventory";

const appearance = {
  ok: { label: "Healthy", Icon: CircleCheck, color: "bg-muted text-foreground" },
  watch: { label: "Watch", Icon: Eye, color: "bg-amber-50 text-amber-900" },
  high: { label: "High risk", Icon: TriangleAlert, color: "bg-orange-50 text-orange-900" },
  critical: { label: "Critical", Icon: OctagonAlert, color: "bg-red-50 text-red-900" },
} satisfies Record<RiskLevel, { label: string; Icon: typeof Eye; color: string }>;

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const { label, Icon, color } = appearance[risk];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${color}`}>
      <Icon size={14} aria-hidden />
      {label}
    </span>
  );
}
