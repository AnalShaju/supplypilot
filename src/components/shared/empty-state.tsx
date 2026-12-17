import type { ReactNode } from "react";
export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-lg border p-8 text-center"><h2 className="font-semibold">{title}</h2><div className="mt-2 text-sm text-muted-foreground">{children}</div></section>;
}
