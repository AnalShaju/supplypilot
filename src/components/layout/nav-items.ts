import { LayoutDashboard, Package, PackagePlus, Map, SlidersHorizontal } from "lucide-react";
export const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/shipments", label: "Shipments", icon: Package },
  { href: "/map", label: "Map", icon: Map },
  { href: "/restock", label: "Restock", icon: PackagePlus },
  { href: "/simulator", label: "Simulator", icon: SlidersHorizontal },
];
