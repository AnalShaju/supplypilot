import { Layers2 } from "lucide-react";

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
        <Layers2 size={19} aria-hidden="true" />
      </span>
      SupplyPilot
    </span>
  );
}
