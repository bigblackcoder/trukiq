"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, Truck, Package, Route, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GlobalSearch } from "@/components/Search/GlobalSearch";
import { EmptyState } from "@/components/ui/empty-state";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const type = searchParams.get("type") || "all";

  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(type);

  useEffect(() => {
    if (query) {
      performSearch(query, activeTab);
    }
  }, [query, activeTab]);

  const performSearch = async (searchQuery, searchType = "all") => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&type=${searchType}`
      );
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
      setIsLoading(false);
    }
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    navigate(`/search?q=${encodeURIComponent(query)}&type=${newTab}`);
  };

  const handleResultClick = (resultType, id) => {
    switch (resultType) {
      case "truck":
        navigate(`/fleet?id=${id}`);
        break;
      case "load":
        navigate(`/load-analysis?id=${id}`);
        break;
      case "trip":
        navigate(`/trips?id=${id}`);
        break;
    }
  };

  if (!query) {
    return (
      <AppShell title="Search">
        <div className="p-4 md:p-6 max-w-4xl mx-auto">
          <div className="mb-6">
            <GlobalSearch className="w-full max-w-2xl mx-auto" />
          </div>
          <EmptyState
            icon={Search}
            title="Search TrukIQ"
            description="Search for trucks, loads, trips, and more across your account."
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={`Search: ${query}`}>
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
        {/* Search Bar */}
        <div className="mb-6">
          <GlobalSearch className="w-full max-w-2xl" />
        </div>

        {/* Results */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#3B82F6]" />
          </div>
        ) : results ? (
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList>
              <TabsTrigger value="all">
                All ({results.total})
              </TabsTrigger>
              <TabsTrigger value="trucks">
                Trucks ({results.trucks.length})
              </TabsTrigger>
              <TabsTrigger value="loads">
                Loads ({results.loads.length})
              </TabsTrigger>
              <TabsTrigger value="trips">
                Trips ({results.trips.length})
              </TabsTrigger>
            </TabsList>

            {/* All Results */}
            <TabsContent value="all" className="space-y-6">
              {results.trucks.length > 0 && (
                <section>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Truck className="w-5 h-5" />
                    Trucks ({results.trucks.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.trucks.map((truck) => (
                      <Card
                        key={truck.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => handleResultClick("truck", truck.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold">
                                {truck.nickname || "Unnamed Truck"}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {truck.make} {truck.model} {truck.year}
                              </p>
                            </div>
                            {truck.is_active && (
                              <Badge variant="default">Active</Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {results.loads.length > 0 && (
                <section>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    Loads ({results.loads.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.loads.map((load) => (
                      <Card
                        key={load.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => handleResultClick("load", load.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold">
                                {load.origin} → {load.destination}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {new Date(load.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            {load.recommendation && (
                              <Badge
                                variant={
                                  load.recommendation === "TAKE"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {load.recommendation}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {results.trips.length > 0 && (
                <section>
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Route className="w-5 h-5" />
                    Trips ({results.trips.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.trips.map((trip) => (
                      <Card
                        key={trip.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => handleResultClick("trip", trip.id)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold">
                                {trip.origin} → {trip.destination}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                {new Date(trip.trip_date).toLocaleDateString()}
                              </p>
                            </div>
                            {trip.actual_profit && (
                              <Badge variant="default">
                                ${trip.actual_profit.toLocaleString()}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {results.total === 0 && (
                <EmptyState
                  icon={Search}
                  title="No results found"
                  description={`No results found for "${query}". Try a different search term.`}
                />
              )}
            </TabsContent>

            {/* Filtered Results */}
            <TabsContent value="trucks">
              {results.trucks.length > 0 ? (
                <div className="grid gap-4">
                  {results.trucks.map((truck) => (
                    <Card
                      key={truck.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => handleResultClick("truck", truck.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">
                              {truck.nickname || "Unnamed Truck"}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {truck.make} {truck.model} {truck.year}
                            </p>
                          </div>
                          {truck.is_active && <Badge variant="default">Active</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Truck}
                  title="No trucks found"
                  description={`No trucks match "${query}".`}
                />
              )}
            </TabsContent>

            <TabsContent value="loads">
              {results.loads.length > 0 ? (
                <div className="grid gap-4">
                  {results.loads.map((load) => (
                    <Card
                      key={load.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => handleResultClick("load", load.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">
                              {load.origin} → {load.destination}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {new Date(load.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          {load.recommendation && (
                            <Badge
                              variant={
                                load.recommendation === "TAKE" ? "default" : "secondary"
                              }
                            >
                              {load.recommendation}
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Package}
                  title="No loads found"
                  description={`No loads match "${query}".`}
                />
              )}
            </TabsContent>

            <TabsContent value="trips">
              {results.trips.length > 0 ? (
                <div className="grid gap-4">
                  {results.trips.map((trip) => (
                    <Card
                      key={trip.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => handleResultClick("trip", trip.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">
                              {trip.origin} → {trip.destination}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {new Date(trip.trip_date).toLocaleDateString()}
                            </p>
                          </div>
                          {trip.actual_profit && (
                            <Badge variant="default">
                              ${trip.actual_profit.toLocaleString()}
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Route}
                  title="No trips found"
                  description={`No trips match "${query}".`}
                />
              )}
            </TabsContent>
          </Tabs>
        ) : null}
      </div>
    </AppShell>
  );
}

