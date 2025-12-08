"use client";

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Truck, Package, Route, Loader2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * GlobalSearch Component
 * 
 * A search bar component that provides global search across the app.
 * Shows search results in a dropdown and navigates to results page on Enter.
 */
export function GlobalSearch({ className, onSelect }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef(null);
  const resultsRef = useRef(null);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      setIsOpen(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target) &&
        resultsRef.current &&
        !resultsRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const performSearch = async (searchQuery) => {
    setIsSearching(true);
    setIsOpen(true);

    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&type=all`);
      const data = await response.json();

      if (data.success) {
        setResults(data.data);
      } else {
        setResults({ trucks: [], loads: [], trips: [], total: 0 });
      }
    } catch (error) {
      console.error("Search error:", error);
      setResults({ trucks: [], loads: [], trips: [], total: 0 });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      setIsOpen(false);
      setQuery("");
    }
  };

  const handleSelect = (type, id) => {
    setIsOpen(false);
    setQuery("");
    
    if (onSelect) {
      onSelect(type, id);
    } else {
      // Default navigation
      switch (type) {
        case "truck":
          navigate(`/fleet?id=${id}`);
          break;
        case "load":
          navigate(`/load-analysis?id=${id}`);
          break;
        case "trip":
          navigate(`/trips?id=${id}`);
          break;
        default:
          navigate(`/search?q=${encodeURIComponent(query)}`);
      }
    }
  };

  const getResultIcon = (type) => {
    switch (type) {
      case "truck":
        return <Truck className="w-4 h-4" />;
      case "load":
        return <Package className="w-4 h-4" />;
      case "trip":
        return <Route className="w-4 h-4" />;
      default:
        return <Search className="w-4 h-4" />;
    }
  };

  const formatResult = (result, type) => {
    switch (type) {
      case "truck":
        return `${result.nickname || "Unnamed"} - ${result.make || ""} ${result.model || ""} ${result.year || ""}`.trim();
      case "load":
        return `${result.origin || ""} → ${result.destination || ""}`.trim();
      case "trip":
        return `${result.origin || ""} → ${result.destination || ""}`.trim();
      default:
        return "";
    }
  };

  const hasResults = results && results.total > 0;
  const showResults = isOpen && (isSearching || hasResults || (query.trim() && results?.total === 0));

  return (
    <div className={cn("relative", className)} ref={searchRef}>
      <form onSubmit={handleSubmit} className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          type="search"
          placeholder="Search trucks, loads, trips..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim() && setIsOpen(true)}
          className="pl-9 pr-9 h-10 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults(null);
              setIsOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </form>

      {/* Search Results Dropdown */}
      {showResults && (
        <div
          ref={resultsRef}
          className="absolute top-full mt-2 w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg z-50 max-h-96 overflow-hidden"
        >
          {isSearching ? (
            <div className="p-4 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Searching...</span>
            </div>
          ) : hasResults ? (
            <div className="overflow-y-auto max-h-96">
              {/* Trucks */}
              {results.trucks.length > 0 && (
                <div className="p-2">
                  <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase">
                    Trucks
                  </div>
                  {results.trucks.map((truck) => (
                    <button
                      key={truck.id}
                      onClick={() => handleSelect("truck", truck.id)}
                      className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-sm"
                    >
                      {getResultIcon("truck")}
                      <span className="flex-1 truncate">{formatResult(truck, "truck")}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Loads */}
              {results.loads.length > 0 && (
                <div className="p-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase">
                    Loads
                  </div>
                  {results.loads.map((load) => (
                    <button
                      key={load.id}
                      onClick={() => handleSelect("load", load.id)}
                      className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-sm"
                    >
                      {getResultIcon("load")}
                      <span className="flex-1 truncate">{formatResult(load, "load")}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Trips */}
              {results.trips.length > 0 && (
                <div className="p-2 border-t border-slate-200 dark:border-slate-700">
                  <div className="px-3 py-1.5 text-xs font-semibold text-slate-500 uppercase">
                    Trips
                  </div>
                  {results.trips.map((trip) => (
                    <button
                      key={trip.id}
                      onClick={() => handleSelect("trip", trip.id)}
                      className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2 text-sm"
                    >
                      {getResultIcon("trip")}
                      <span className="flex-1 truncate">{formatResult(trip, "trip")}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* View All Results */}
              {results.total > 5 && (
                <div className="p-2 border-t border-slate-200 dark:border-slate-700">
                  <button
                    onClick={handleSubmit}
                    className="w-full px-3 py-2 text-center text-sm text-[#3B82F6] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium"
                  >
                    View all {results.total} results
                  </button>
                </div>
              )}
            </div>
          ) : query.trim() && results?.total === 0 ? (
            <div className="p-4 text-center text-sm text-slate-500">
              No results found for "{query}"
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

