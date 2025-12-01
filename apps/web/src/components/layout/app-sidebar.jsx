"use client";

import {
  Activity,
  Calculator,
  Truck,
  Settings,
  Sparkles,
  BarChart3,
  LogOut,
  User,
  HelpCircle,
  Search,
  CreditCard,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const primaryNavItems = [
  { href: "/", icon: Activity, label: "Dashboard" },
  { href: "/feed", icon: Sparkles, label: "AI Feed" },
  { href: "/insights", icon: BarChart3, label: "Insights" },
  { href: "/weight-calculator", icon: Calculator, label: "Calculator" },
  { href: "/fleet", icon: Truck, label: "Fleet" },
];

const secondaryNavItems = [
  { href: "/pricing", icon: CreditCard, label: "Upgrade" },
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/account/profile", icon: User, label: "Profile" },
  { href: "/help", icon: HelpCircle, label: "Help" },
];

export function AppSidebar({ user }) {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  const isActive = (href) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-slate-100 bg-white">
      {/* Logo Header */}
      <SidebarHeader className="h-24 flex-row items-center justify-center border-b border-slate-100 px-4">
        <div className="flex items-center justify-center">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className={cn(
              "transition-all duration-200",
              isCollapsed ? "w-12 h-12" : "w-20 h-20"
            )}
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* Primary Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-400 text-xs font-medium uppercase tracking-wider px-3 mb-2">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className={cn(
                        "rounded-lg h-11 px-3 transition-all duration-200",
                        active
                          ? "bg-[#3B82F6]/10 text-[#3B82F6] border-l-2 border-[#3B82F6]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <a href={item.href} className="flex items-center gap-3">
                        <Icon
                          className={cn("h-5 w-5", active ? "text-[#3B82F6]" : "text-slate-400")}
                          strokeWidth={1.8}
                        />
                        <span className={cn("font-medium", active && "font-semibold")}>{item.label}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="my-4 bg-slate-100" />

        {/* Secondary Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-400 text-xs font-medium uppercase tracking-wider px-3 mb-2">
            Account
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {secondaryNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.label}
                      className={cn(
                        "rounded-lg h-11 px-3 transition-all duration-200",
                        active
                          ? "bg-[#3B82F6]/10 text-[#3B82F6] border-l-2 border-[#3B82F6]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <a href={item.href} className="flex items-center gap-3">
                        <Icon
                          className={cn("h-5 w-5", active ? "text-[#3B82F6]" : "text-slate-400")}
                          strokeWidth={1.8}
                        />
                        <span className={cn("font-medium", active && "font-semibold")}>{item.label}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer with User + Logout */}
      <SidebarFooter className="border-t border-slate-100 p-3">
        <SidebarMenu className="space-y-1">
          {/* User info */}
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={user?.name || "Profile"}
              className="h-14 rounded-xl hover:bg-slate-100 px-3"
            >
              <a href="/account/profile" className="flex items-center gap-3">
                <Avatar className="h-9 w-9 ring-2 ring-[#2563EB]/20">
                  <AvatarFallback className="bg-[#2563EB] text-white text-sm font-semibold">
                    {user?.name?.charAt(0) || "D"}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-semibold text-slate-900 truncate max-w-[140px]">
                      {user?.name || "Demo Driver"}
                    </span>
                    <span className="text-xs text-slate-500">Driver</span>
                  </div>
                )}
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Logout */}
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Logout"
              className="rounded-xl h-11 px-3 text-red-500 hover:text-red-600 hover:bg-red-50"
            >
              <a href="/account/logout" className="flex items-center gap-3">
                <LogOut className="h-5 w-5" strokeWidth={1.8} />
                <span className="font-medium">Logout</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
