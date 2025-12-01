import { useLocation } from "react-router";
import {
  Activity,
  Calculator,
  Truck,
  Settings,
  Sparkles,
  Map,
  Fuel,
  BarChart3,
  User,
  LogOut,
  HelpCircle,
} from "lucide-react";

// Navigation items configuration
const primaryNavItems = [
  { href: "/", icon: Activity, label: "Dashboard" },
  { href: "/feed", icon: Sparkles, label: "AI Feed" },
  { href: "/insights", icon: BarChart3, label: "Insights" },
  { href: "/weight-calculator", icon: Calculator, label: "Calculator" },
  { href: "/fleet", icon: Truck, label: "Fleet" },
];

const secondaryNavItems = [
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/account/profile", icon: User, label: "Profile" },
  { href: "/help", icon: HelpCircle, label: "Help" },
];

function NavItem({ href, icon: Icon, label, isActive }) {
  return (
    <a
      href={href}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
        isActive
          ? "bg-blue-600 text-white"
          : "text-slate-300 hover:bg-slate-700/50 hover:text-white"
      }`}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      <span className="text-sm font-medium">{label}</span>
    </a>
  );
}

// Collapsed rail for tablet breakpoint (768-1023px)
export function NavigationRail() {
  // Get current path using useLocation from react-router
  let currentPath = "/";
  try {
    const location = useLocation();
    currentPath = location.pathname;
  } catch {
    // Fallback for SSR or when router context unavailable
    if (typeof window !== "undefined") {
      currentPath = window.location.pathname;
    }
  }

  return (
    <>
      {/* Collapsed rail for tablet (md to lg) */}
      <aside className="hidden md:flex lg:hidden fixed top-16 left-0 flex-col items-center w-16 py-6 space-y-2 h-[calc(100vh-4rem)] bg-slate-800 border-r border-slate-700">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPath === item.href ||
            (item.href !== "/" && currentPath.startsWith(item.href));
          return (
            <a
              key={item.href}
              href={item.href}
              className={`p-3 rounded-lg transition-all ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-slate-700 hover:text-white"
              }`}
              title={item.label}
            >
              <Icon className="w-5 h-5" />
            </a>
          );
        })}

        <div className="flex-1" />

        {/* Secondary nav at bottom */}
        <div className="border-t border-slate-700 pt-4 space-y-2">
          <a
            href="/settings"
            className="p-3 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-white transition-all"
            title="Settings"
          >
            <Settings className="w-5 h-5" />
          </a>
          <a
            href="/account/logout"
            className="p-3 rounded-lg text-slate-400 hover:bg-red-600/20 hover:text-red-400 transition-all"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </a>
        </div>
      </aside>

      {/* Full sidebar for desktop (lg and up) - 260px width */}
      <aside className="hidden lg:flex fixed top-0 left-0 flex-col w-[260px] h-screen bg-slate-800 border-r border-slate-700">
        {/* Logo section */}
        <div className="flex items-center gap-3 px-6 h-16 border-b border-slate-700">
          <img
            src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            alt="TrukIQ Logo"
            className="w-10 h-10"
          />
          <span className="text-white font-semibold text-lg">TrukIQ</span>
        </div>

        {/* Primary navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {primaryNavItems.map((item) => {
            const isActive = currentPath === item.href ||
              (item.href !== "/" && currentPath.startsWith(item.href));
            return (
              <NavItem
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                isActive={isActive}
              />
            );
          })}
        </nav>

        {/* Secondary navigation at bottom */}
        <div className="border-t border-slate-700 px-3 py-4 space-y-1">
          {secondaryNavItems.map((item) => {
            const isActive = currentPath === item.href ||
              (item.href !== "/" && currentPath.startsWith(item.href));
            return (
              <NavItem
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                isActive={isActive}
              />
            );
          })}

          {/* Logout button */}
          <a
            href="/account/logout"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-red-600/20 hover:text-red-400 transition-all"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">Logout</span>
          </a>
        </div>
      </aside>
    </>
  );
}
