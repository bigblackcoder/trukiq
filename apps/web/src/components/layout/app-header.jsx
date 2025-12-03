"use client";

import { useState } from "react";
import {
  Bell,
  Search,
  Sun,
  Moon,
  X,
  AlertTriangle,
  Zap,
  Truck,
  Wrench,
  CheckCheck,
} from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useTheme } from "@/contexts/ThemeContext";
import { useNotifications } from "@/contexts/NotificationContext";

// Notification icon by type
const notificationIcons = {
  alert: AlertTriangle,
  insight: Zap,
  load: Truck,
  maintenance: Wrench,
};

// Severity colors
const severityColors = {
  critical: "bg-red-500",
  warning: "bg-amber-500",
  success: "bg-green-500",
  info: "bg-blue-500",
};

function formatTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - new Date(timestamp)) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function AppHeader({
  user,
  trucks = [],
  selectedTruck,
  onTruckChange,
  title,
  actions,
}) {
  const { theme, toggleTheme } = useTheme();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();
  const [notificationOpen, setNotificationOpen] = useState(false);

  const isDarkMode = theme === "dark";

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 md:px-6 transition-colors">
      {/* Mobile Menu Trigger */}
      <SidebarTrigger className="md:hidden text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg" />

      {/* Desktop: Sidebar Toggle + Title */}
      <div className="hidden md:flex items-center gap-4">
        <SidebarTrigger className="text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg" />
        {title && (
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
        )}
      </div>

      {/* Mobile: Logo + Title */}
      <div className="flex md:hidden items-center gap-3 flex-1">
        <img
          src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
          alt="TrukIQ Logo"
          className="w-16 h-16"
        />
        {title && (
          <span className="font-semibold text-slate-900 dark:text-white truncate">{title}</span>
        )}
      </div>

      {/* Search (Desktop only) */}
      <div className="hidden lg:flex flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" strokeWidth={1.8} />
          <Input
            type="search"
            placeholder="Search trucks, loads, insights..."
            className="pl-9 h-10 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 lg:hidden" />

      {/* Right side actions */}
      <div className="flex items-center gap-2">
        {/* Truck Selector (if trucks available) */}
        {trucks.length > 0 && (
          <Select
            value={selectedTruck?.id?.toString() || ""}
            onValueChange={(value) => {
              const truck = trucks.find((t) => t.id.toString() === value);
              onTruckChange?.(truck);
            }}
          >
            <SelectTrigger className="w-[140px] md:w-[180px] h-10 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 [&>svg]:text-slate-500">
              <SelectValue placeholder="Select truck" />
            </SelectTrigger>
            <SelectContent className="rounded-xl dark:bg-slate-800 dark:border-slate-700">
              {trucks.map((truck) => (
                <SelectItem key={truck.id} value={truck.id.toString()} className="dark:text-white dark:focus:bg-slate-700">
                  {truck.nickname || `${truck.make} ${truck.model}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Custom Actions */}
        {actions}

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          onClick={toggleTheme}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDarkMode ? (
            <Sun className="h-5 w-5" strokeWidth={1.8} />
          ) : (
            <Moon className="h-5 w-5" strokeWidth={1.8} />
          )}
        </Button>

        {/* Notifications */}
        <Sheet open={notificationOpen} onOpenChange={setNotificationOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-10 w-10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              <Bell className="h-5 w-5" strokeWidth={1.8} />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px] bg-red-500 text-white border-2 border-white dark:border-slate-900 rounded-full">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-full sm:max-w-md p-0 dark:bg-slate-900 dark:border-slate-700">
            <SheetHeader className="p-4 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <SheetTitle className="text-lg font-semibold text-slate-900 dark:text-white">
                  Notifications
                </SheetTitle>
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-[#3B82F6] hover:text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  >
                    <CheckCheck className="h-4 w-4 mr-1" />
                    Mark all read
                  </Button>
                )}
              </div>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-80px)]">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500 dark:text-slate-400">
                  <Bell className="h-12 w-12 mb-4 opacity-50" />
                  <p className="text-sm">No notifications yet</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {notifications.map((notification) => {
                    const Icon = notificationIcons[notification.type] || Bell;
                    return (
                      <div
                        key={notification.id}
                        className={cn(
                          "p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer",
                          !notification.read && "bg-blue-50/50 dark:bg-blue-900/10"
                        )}
                        onClick={() => markAsRead(notification.id)}
                      >
                        <div className="flex gap-3">
                          <div
                            className={cn(
                              "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
                              severityColors[notification.severity] || "bg-slate-200 dark:bg-slate-700"
                            )}
                          >
                            <Icon className="h-5 w-5 text-white" strokeWidth={1.8} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className={cn(
                                "text-sm text-slate-900 dark:text-white",
                                !notification.read && "font-semibold"
                              )}>
                                {notification.title}
                              </p>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 -mt-1 -mr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeNotification(notification.id);
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                              {notification.message}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                              {formatTimeAgo(notification.timestamp)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* User Avatar (Desktop) */}
        <a href="/account/profile" className="hidden md:flex">
          <Avatar className="h-10 w-10 cursor-pointer ring-2 ring-slate-200 dark:ring-slate-700 hover:ring-[#3B82F6]/50 transition-all" role="button" aria-label="User profile" tabIndex={0}>
            <AvatarFallback className="bg-[#3B82F6] text-white text-sm font-semibold">
              {user?.name?.charAt(0) || "D"}
            </AvatarFallback>
          </Avatar>
        </a>
      </div>
    </header>
  );
}
