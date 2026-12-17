import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardShell } from "@/components/layout/dashboard-shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SidebarProvider><DashboardShell>{children}</DashboardShell></SidebarProvider>;
}
