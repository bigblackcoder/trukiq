"use client";

/**
 * Load Analysis Page
 * Story 2.6: Load Analysis Page (Web)
 *
 * Dedicated page for analyzing load profitability with AI predictions.
 * Includes freemium usage limits (3 analyses/month for free users).
 */

import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Truck, History, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout";
import { LoadInputForm } from "@/components/AI/LoadInputForm";
import { PredictionDisplay } from "@/components/AI/PredictionDisplay";
import { useLoadAnalysis, usePredictions } from "@/hooks/usePrediction";
import { useUsageLimit } from "@/hooks/useUsageLimit";
import { PaywallModal } from "@/components/PaywallModal";
import { UsageBadge } from "@/components/UsageBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WobbleCard } from "@/components/aceternity/wobble-card";

export default function LoadAnalysisPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const predictionId = searchParams.get("id");

  const [trucks, setTrucks] = useState([]);
  const [trucksLoading, setTrucksLoading] = useState(true);
  const [currentPrediction, setCurrentPrediction] = useState(null);
  const [showPaywall, setShowPaywall] = useState(false);

  // Freemium usage tracking
  // TODO: Get userPlan from auth context when subscription system is ready
  const { usageCount, limit, hasReachedLimit, incrementUsage, canAnalyze, isPro } = useUsageLimit("free");

  const {
    prediction,
    isLoading: predictionLoading,
    createPrediction,
    isCreating,
    acceptLoad,
    rejectLoad,
    isUpdating,
  } = useLoadAnalysis(predictionId);

  // Recent predictions for sidebar
  const { data: recentPredictions } = usePredictions({ limit: 5 });

  // Fetch trucks on mount
  useEffect(() => {
    fetchTrucks();
  }, []);

  // Update current prediction when loaded
  useEffect(() => {
    if (prediction) {
      setCurrentPrediction(prediction);
    }
  }, [prediction]);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (!response.ok) throw new Error("Failed to fetch trucks");
      const data = await response.json();
      setTrucks(data);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      toast.error("Failed to load trucks");
    } finally {
      setTrucksLoading(false);
    }
  };

  const handleSubmit = async (formData) => {
    // Check if user can analyze (freemium limit)
    if (!canAnalyze()) {
      setShowPaywall(true);
      return;
    }

    try {
      const result = await createPrediction({
        truck_id: formData.truck_id,
        origin: formData.origin,
        destination: formData.destination,
        load_weight_lbs: formData.load_weight_lbs,
        rate_offered: formData.rate_offered,
      });

      if (result?.data?.id) {
        // Increment usage count on successful analysis
        incrementUsage();
        // Update URL with prediction ID
        setSearchParams({ id: result.data.id });
        setCurrentPrediction(result);
        toast.success("Analysis complete!");
      }
    } catch (error) {
      console.error("Prediction error:", error);
      toast.error(error.message || "Failed to analyze load");
    }
  };

  const handleAccept = async () => {
    try {
      await acceptLoad();
      toast.success("Load accepted! Remember to complete the trip when done.");
    } catch (error) {
      toast.error("Failed to accept load");
    }
  };

  const handleReject = async () => {
    try {
      await rejectLoad();
      toast.success("Load passed");
    } catch (error) {
      toast.error("Failed to update");
    }
  };

  const handleSelectRecent = (id) => {
    setSearchParams({ id });
  };

  if (trucksLoading) {
    return (
      <AppShell title="Load Analysis">
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Load Analysis">
      {/* Paywall Modal */}
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        usageCount={usageCount}
        limit={typeof limit === "number" ? limit : 3}
      />

      <div className="p-4 md:p-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">Load Analysis</h1>
            <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Powered
            </Badge>
            {/* Usage Badge */}
            <UsageBadge
              usageCount={usageCount}
              limit={typeof limit === "number" ? limit : 3}
              isPro={isPro}
            />
          </div>

          <Button variant="outline" asChild>
            <a href="/fleet">
              <Truck className="w-4 h-4 mr-2" />
              Manage Fleet
            </a>
          </Button>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Input Form wrapped in WobbleCard */}
              <WobbleCard containerClassName="w-full">
                <LoadInputForm
                  trucks={trucks}
                  onSubmit={handleSubmit}
                  isLoading={isCreating}
                />
              </WobbleCard>

              {/* Prediction Results */}
              {(currentPrediction || predictionLoading) && (
                <Card>
                  <CardContent className="p-6">
                    {predictionLoading ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading prediction...</p>
                      </div>
                    ) : currentPrediction ? (
                      <PredictionDisplay
                        prediction={currentPrediction}
                        onAccept={handleAccept}
                        onReject={handleReject}
                        isUpdating={isUpdating}
                      />
                    ) : null}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar - Recent Analyses */}
            <div className="lg:col-span-1">
              <Card className="sticky top-6">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Recent Analyses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-auto max-h-[400px]">
                    {recentPredictions?.data?.length > 0 ? (
                      <div className="space-y-3">
                        {recentPredictions.data.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => handleSelectRecent(item.id)}
                            className={`w-full text-left p-3 rounded-lg border transition-all ${
                              item.id === predictionId
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50 hover:bg-muted"
                            }`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <span className="text-sm font-medium text-foreground truncate max-w-[150px]">
                                {item.origin_address?.split(",")[0] || "Origin"} →{" "}
                                {item.destination_address?.split(",")[0] || "Dest"}
                              </span>
                              <RecommendationDot recommendation={item.recommendation} />
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>{item.route_miles?.toFixed(0)} mi</span>
                              <span
                                className={
                                  item.predicted_profit >= 0
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-red-600 dark:text-red-400"
                                }
                              >
                                {item.predicted_profit >= 0 ? "+" : ""}$
                                {item.predicted_profit?.toFixed(0)}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No recent analyses yet.
                        <br />
                        Start by analyzing a load above.
                      </p>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function RecommendationDot({ recommendation }) {
  const colors = {
    TAKE: "bg-green-500",
    PASS: "bg-red-500",
    CONSIDER: "bg-amber-500",
  };

  return (
    <span
      className={`w-2 h-2 rounded-full ${colors[recommendation] || "bg-slate-300"}`}
      title={recommendation}
    />
  );
}
