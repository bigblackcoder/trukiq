import { Menu, Bell, User, ChevronDown, Truck, Search, Sun, Moon } from "lucide-react";
import { useState } from "react";
import { useUserProfile } from "@/hooks/useUserProfile";

export function Header({
  mobileMenuOpen,
  setMobileMenuOpen,
  trucks,
  selectedTruck,
  setSelectedTruck,
  criticalAlerts,
  highAlerts,
  user,
}) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const { profile: userProfile } = useUserProfile();
  
  // Get display name: prefer profile name, then session user name, then email prefix, then fallback
  const displayName = userProfile?.name || user?.name || user?.email?.split('@')[0] || "User";

  return (
    <>
      {/* Mobile/Tablet Header - Hidden on desktop (lg and up) */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-10 flex items-center justify-between px-4 md:px-6 h-16 bg-white shadow-sm">
        {/* Left group */}
        <button
          className="md:hidden p-2 rounded-full hover:bg-gray-100"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5 stroke-2 text-slate-500" />
        </button>

        <div className="flex items-center">
          <div className="flex items-center">
            <img
              src="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
              alt="TrukIQ Logo"
              className="w-10 h-10"
            />
          </div>

          {/* Truck Switcher */}
          {trucks.length > 0 && (
            <div className="ml-6 relative">
              <select
                value={selectedTruck?.id || ""}
                onChange={(e) => {
                  const truck = trucks.find((t) => t.id === e.target.value);
                  setSelectedTruck(truck);
                }}
                className="appearance-none bg-gray-100 rounded-full pl-4 pr-8 py-2 text-sm font-medium text-slate-700 hover:bg-gray-200 cursor-pointer"
              >
                {trucks.map((truck) => (
                  <option key={truck.id} value={truck.id}>
                    {truck.nickname} - {truck.make} {truck.model}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          )}
        </div>

        {/* Right cluster */}
        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex items-center text-sm font-medium text-slate-600">
            <User className="w-5 h-5 mr-2 text-slate-400" />
            {displayName}
          </div>
          <button
            className="relative p-2 rounded-full hover:bg-gray-100"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-slate-400" />
            {(criticalAlerts.length > 0 || highAlerts.length > 0) && (
              <span
                className={`absolute top-1 right-1 h-2 w-2 rounded-full ${criticalAlerts.length > 0 ? "bg-red-600" : "bg-amber-500"}`}
              ></span>
            )}
          </button>
        </div>
      </header>

      {/* Desktop Top Bar - Only shown on lg and up */}
      <header className="hidden lg:flex fixed top-0 left-[260px] right-0 z-10 items-center justify-between px-6 h-16 bg-white shadow-sm border-b border-gray-100">
        {/* Search bar */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search trucks, orders, routes..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Right cluster */}
        <div className="flex items-center space-x-4">
          {/* Truck Switcher */}
          {trucks.length > 0 && (
            <div className="relative">
              <select
                value={selectedTruck?.id || ""}
                onChange={(e) => {
                  const truck = trucks.find((t) => t.id === e.target.value);
                  setSelectedTruck(truck);
                }}
                className="appearance-none bg-gray-100 rounded-full pl-4 pr-8 py-2 text-sm font-medium text-slate-700 hover:bg-gray-200 cursor-pointer"
              >
                {trucks.map((truck) => (
                  <option key={truck.id} value={truck.id}>
                    {truck.nickname} - {truck.make} {truck.model}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          )}

          {/* Theme toggle */}
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-full hover:bg-gray-100 text-slate-400"
            aria-label="Toggle theme"
          >
            {isDarkMode ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>

          {/* Notifications */}
          <button
            className="relative p-2 rounded-full hover:bg-gray-100"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-slate-400" />
            {(criticalAlerts.length > 0 || highAlerts.length > 0) && (
              <span
                className={`absolute top-1 right-1 h-2 w-2 rounded-full ${criticalAlerts.length > 0 ? "bg-red-600" : "bg-amber-500"}`}
              ></span>
            )}
          </button>

          {/* Profile avatar */}
          <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
              {displayName?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span className="text-sm font-medium text-slate-700">
              {displayName}
            </span>
          </div>
        </div>
      </header>
    </>
  );
}
