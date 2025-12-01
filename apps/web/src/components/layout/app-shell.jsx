"use client";

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { AppHeader } from "./app-header";
import { FloatingDock } from "@/components/aceternity/floating-dock";
import {
  Activity,
  Sparkles,
  BarChart3,
  Calculator,
  Truck,
} from "lucide-react";
import { useLocation } from "react-router-dom";

const dockItems = [
  { title: "Dashboard", icon: <Activity className="w-full h-full" />, href: "/" },
  { title: "AI Feed", icon: <Sparkles className="w-full h-full" />, href: "/feed" },
  { title: "Insights", icon: <BarChart3 className="w-full h-full" />, href: "/insights" },
  { title: "Calculator", icon: <Calculator className="w-full h-full" />, href: "/weight-calculator" },
  { title: "Fleet", icon: <Truck className="w-full h-full" />, href: "/fleet" },
];

export function AppShell({
  children,
  user,
  trucks,
  selectedTruck,
  onTruckChange,
  criticalAlerts,
  highAlerts,
  title,
  headerActions,
  showMobileDock = true,
}) {
  const location = useLocation();

  // Mark active dock item
  const dockItemsWithActive = dockItems.map((item) => ({
    ...item,
    isActive:
      item.href === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.href),
  }));

  return (
    <SidebarProvider defaultOpen={true}>
      <AppSidebar user={user} />
      <SidebarInset className="flex flex-col min-h-svh">
        <AppHeader
          user={user}
          trucks={trucks}
          selectedTruck={selectedTruck}
          onTruckChange={onTruckChange}
          criticalAlerts={criticalAlerts}
          highAlerts={highAlerts}
          title={title}
          actions={headerActions}
        />
        <main className="flex-1 overflow-auto pb-20 md:pb-0">
          {children}
        </main>
        {/* Mobile Floating Dock */}
        {showMobileDock && (
          <FloatingDock
            items={dockItemsWithActive}
            mobileClassName="md:hidden"
            className="hidden" // Hide desktop dock, we use sidebar
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
