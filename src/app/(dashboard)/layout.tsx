import { Suspense } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardShell } from "@/components/layout/dashboard-shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Suspense fallback={<p role="status">Loading dashboard…</p>}>
        <DashboardShell>{children}</DashboardShell>
      </Suspense>
    </SidebarProvider>
  );
}
