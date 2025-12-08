import { useState } from "react";
import {
  X,
  Activity,
  Calculator,
  Truck,
  Settings,
  Sparkles,
  BarChart3,
  User,
  LogOut,
  HelpCircle,
  Sun,
  Moon,
  ChevronRight,
} from "lucide-react";
import { useUserProfile } from "@/hooks/useUserProfile";

export function MobileMenu({ mobileMenuOpen, setMobileMenuOpen, user }) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const { profile: userProfile } = useUserProfile();
  
  // Get display name: prefer profile name, then session user name, then email prefix, then fallback
  const displayName = userProfile?.name || user?.name || user?.email?.split('@')[0] || "User";

  if (!mobileMenuOpen) return null;

  const primaryNavItems = [
    { href: "/", icon: Activity, label: "Dashboard" },
    { href: "/feed", icon: Sparkles, label: "AI Feed" },
    { href: "/insights", icon: BarChart3, label: "Insights" },
    { href: "/weight-calculator", icon: Calculator, label: "Calculator" },
    { href: "/fleet", icon: Truck, label: "Fleet" },
  ];

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <div className="fixed inset-0 z-20 md:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Drawer */}
      <div className="fixed top-0 left-0 w-[280px] h-full bg-white shadow-xl flex flex-col">
        {/* Header with profile */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <img
                src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
                alt="TrukIQ Logo"
                className="w-10 h-10"
              />
              <span className="font-semibold text-slate-800">TrukIQ</span>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close menu"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* User profile section */}
          <a
            href="/account/profile"
            onClick={handleNavClick}
            className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-semibold">
              {displayName?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-800 truncate">
                {displayName}
              </p>
              <p className="text-sm text-slate-500">Driver</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </a>
        </div>

        {/* Primary navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              typeof window !== "undefined" &&
              window.location.pathname === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={handleNavClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-600 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Bottom section */}
        <div className="border-t border-gray-100 p-3 space-y-1">
          {/* Theme toggle */}
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-slate-600 hover:bg-gray-50 transition-all"
          >
            <div className="flex items-center gap-3">
              {isDarkMode ? (
                <Moon className="w-5 h-5" />
              ) : (
                <Sun className="w-5 h-5" />
              )}
              <span className="font-medium">
                {isDarkMode ? "Dark Mode" : "Light Mode"}
              </span>
            </div>
            <div
              className={`w-10 h-6 rounded-full transition-colors ${
                isDarkMode ? "bg-blue-600" : "bg-gray-200"
              } flex items-center ${
                isDarkMode ? "justify-end" : "justify-start"
              } px-1`}
            >
              <div className="w-4 h-4 bg-white rounded-full shadow" />
            </div>
          </button>

          {/* Settings */}
          <a
            href="/settings"
            onClick={handleNavClick}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-gray-50 transition-all"
          >
            <Settings className="w-5 h-5" />
            <span className="font-medium">Settings</span>
          </a>

          {/* Help & Support */}
          <a
            href="/help"
            onClick={handleNavClick}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-gray-50 transition-all"
          >
            <HelpCircle className="w-5 h-5" />
            <span className="font-medium">Help & Support</span>
          </a>

          {/* App version */}
          <div className="px-4 py-2">
            <p className="text-xs text-slate-400">Version 1.0.0</p>
          </div>

          {/* Logout */}
          <a
            href="/account/logout"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </a>
        </div>
      </div>
    </div>
  );
}
