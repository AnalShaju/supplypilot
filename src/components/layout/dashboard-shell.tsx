"use client";

import {Toaster} from "@/components/ui/sonner";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sidebar, SidebarHeader, SidebarContent, SidebarInset, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { navItems } from "./nav-items";
import { Wordmark } from "./wordmark";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const active = navItems.find(item => path === item.href || path.startsWith(item.href + "/"));

  return (
    <>
      <Sidebar>
        <SidebarHeader className="h-16 justify-center border-b px-5">
          <Link href="/" aria-label="SupplyPilot home"><Wordmark /></Link>
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label="Dashboard" className="grid gap-1 p-3">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setOpenMobile(false)}
                aria-current={active?.href === href ? "page" : undefined}
                className="flex items-center gap-3 rounded-md border border-transparent px-3 py-2.5 text-sm hover:bg-muted aria-[current=page]:border-border aria-[current=page]:bg-background aria-[current=page]:font-semibold">
                <Icon size={17} aria-hidden />{label}
              </Link>
            ))}
          </nav>
        </SidebarContent>
      </Sidebar>
      <Toaster theme="light"/><SidebarInset className="min-w-0">
        <header className="flex h-16 items-center gap-4 border-b px-4 text-sm sm:px-8">
          <SidebarTrigger /><span className="border-l pl-4 text-muted-foreground">{active?.label}</span><Link href="/shipments/new" className="pilot-action ml-auto">New shipment</Link>
        </header>
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-7 md:px-8 md:py-10">{children}</div>
      </SidebarInset>
    </>
  );
}

