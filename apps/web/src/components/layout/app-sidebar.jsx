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
import { useUserRole } from "@/hooks/useUserRole";
import { useUserProfile } from "@/hooks/useUserProfile";
import { canManageFleet, canViewInsights, canAnalyzeLoads, getRoleDisplayName } from "@/utils/permissions";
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

// Navigation items with role requirements
const getPrimaryNavItems = (role) => {
  const allItems = [
    { href: "/", icon: Activity, label: "Dashboard", roles: ["*"] },
    { href: "/feed", icon: Sparkles, label: "AI Feed", roles: ["fleet_owner", "owner_operator", "dispatcher"] },
    { href: "/insights", icon: BarChart3, label: "Insights", roles: ["*"] },
    { href: "/weight-calculator", icon: Calculator, label: "Calculator", roles: ["*"] },
    { href: "/fleet", icon: Truck, label: "Fleet", roles: ["fleet_owner", "owner_operator"] },
  ];

  return allItems.filter(item => 
    item.roles.includes("*") || item.roles.includes(role)
  );
};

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
  const { role, isLoading: roleLoading } = useUserRole();
  const { profile: userProfile } = useUserProfile();

  // Get display name: prefer profile name, then session user name, then email prefix, then fallback
  const displayName = userProfile?.name || user?.name || user?.email?.split('@')[0] || "User";

  const isActive = (href) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const primaryNavItems = getPrimaryNavItems(role || "owner_operator");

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
              isCollapsed ? "w-16 h-16" : "w-28 h-28"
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
              tooltip={displayName || "Profile"}
              className="h-14 rounded-xl hover:bg-slate-100 px-3"
            >
              <a href="/account/profile" className="flex items-center gap-3">
                <Avatar className="h-9 w-9 ring-2 ring-[#2563EB]/20">
                  <AvatarFallback className="bg-[#2563EB] text-white text-sm font-semibold">
                    {displayName?.charAt(0)?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-semibold text-slate-900 truncate max-w-[140px]">
                      {displayName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {roleLoading ? "Loading..." : getRoleDisplayName(role || "owner_operator")}
                    </span>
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
