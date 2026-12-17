import {Suspense} from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import Loading from "./loading";
export default function Layout({ children }: { children: React.ReactNode }) {
 return <SidebarProvider><Suspense fallback={<Loading/>}><DashboardShell>{children}</DashboardShell></Suspense></SidebarProvider>;
}