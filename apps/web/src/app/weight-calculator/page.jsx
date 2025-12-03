"use client";

import { useState, useEffect } from "react";
import {
  Calculator,
  Weight,
  AlertTriangle,
  CheckCircle,
  Truck,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Info,
  Zap,
} from "lucide-react";

import { AppShell } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CardSpotlight } from "@/components/aceternity/card-spotlight";

export default function WeightCalculator() {
  const [trucks, setTrucks] = useState([]);
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [cargoWeight, setCargoWeight] = useState("");
  const [calculation, setCalculation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [trucksLoading, setTrucksLoading] = useState(true);

  useEffect(() => {
    fetchTrucks();
  }, []);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (!response.ok) {
        throw new Error(`Error fetching trucks: ${response.status}`);
      }
      const trucksData = await response.json();
      setTrucks(trucksData);
      if (trucksData.length > 0) {
        const activeTruck = trucksData.find((truck) => truck.is_active) || trucksData[0];
        setSelectedTruck(activeTruck);
      }
      setTrucksLoading(false);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      setError("Failed to load trucks");
      setTrucksLoading(false);
    }
  };


  const calculateWeight = async () => {
    if (!cargoWeight || !selectedTruck) {
      setError("Please enter cargo weight and select a truck");
      return;
    }

    const weight = parseFloat(cargoWeight);
    if (isNaN(weight) || weight < 0) {
      setError("Please enter a valid cargo weight");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/weight-calculator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          truck_id: selectedTruck.id,
          cargo_weight: weight,
        }),
      });

      if (!response.ok) {
        throw new Error(`Calculation failed: ${response.status}`);
      }

      const result = await response.json();
      setCalculation(result);
    } catch (error) {
      console.error("Failed to calculate weight:", error);
      setError("Failed to calculate weight distribution");
    } finally {
      setLoading(false);
    }
  };

  const resetCalculation = () => {
    setCargoWeight("");
    setCalculation(null);
    setError("");
  };

  const getStatusColor = (weight, limit) => {
    const percentage = (weight / limit) * 100;
    if (percentage > 100) return "text-red-600 bg-red-50";
    if (percentage > 90) return "text-amber-600 bg-amber-50";
    return "text-green-600 bg-green-50";
  };

  const getStatusIcon = (weight, limit) => {
    const percentage = (weight / limit) * 100;
    if (percentage > 100)
      return <AlertTriangle className="w-5 h-5 text-red-500" />;
    if (percentage > 90)
      return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    return <CheckCircle className="w-5 h-5 text-green-500" />;
  };

  if (trucksLoading) {
    return (
      <AppShell title="Weight Calculator">
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading calculator...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      trucks={trucks}
      selectedTruck={selectedTruck}
      onTruckChange={setSelectedTruck}
      title="Weight Calculator"
    >
      <div className="p-4 md:p-6 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Weight Calculator</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Calculate legal axle weight distribution & load positioning
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant="outline" className="w-fit">
              <Weight className="w-3 h-3 mr-1" />
              DOT Compliant
            </Badge>
          </div>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Input Section with CardSpotlight */}
          <CardSpotlight>
            <CardHeader>
              <CardTitle>Calculate Weight Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Truck Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Select Truck
                  </label>
                  <Select
                    value={selectedTruck?.id?.toString() || ""}
                    onValueChange={(value) => {
                      const truck = trucks.find((t) => t.id.toString() === value);
                      setSelectedTruck(truck);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a truck..." />
                    </SelectTrigger>
                    <SelectContent>
                      {trucks.map((truck) => (
                        <SelectItem key={truck.id} value={truck.id.toString()}>
                          {truck.nickname || `${truck.make} ${truck.model}`} - {truck.make} {truck.model} {truck.year ? `(${truck.year})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Cargo Weight Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Cargo Weight (lbs)
                  </label>
                  <Input
                    type="number"
                    value={cargoWeight}
                    onChange={(e) => setCargoWeight(e.target.value)}
                    placeholder="Enter cargo weight..."
                    min="0"
                    max="80000"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={calculateWeight}
                  disabled={loading || !cargoWeight || !selectedTruck}
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  {loading ? "Calculating..." : "Calculate"}
                </Button>

                <Button variant="outline" onClick={resetCalculation}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}
            </CardContent>
          </CardSpotlight>

          {/* Results Section */}
          {calculation && (
            <div className="space-y-6">

              {/* Profitability Analysis - NEW */}
              {calculation.profitability && (
                <Card className="border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      Profitability Analysis (Weight-Based)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-emerald-200 dark:border-emerald-800">
                        <div className="text-sm text-muted-foreground mb-1">Gross Revenue</div>
                        <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                          ${calculation.profitability.grossRevenue.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          @ ${calculation.profitability.quotedRate}/mile
                        </div>
                      </div>
                      <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-red-200 dark:border-red-800">
                        <div className="text-sm text-muted-foreground mb-1">Hidden Costs</div>
                        <div className="text-2xl font-bold text-red-700 dark:text-red-400">
                          ${calculation.profitability.costs.total.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Fuel: ${calculation.profitability.costs.fuel.toFixed(0)} • 
                          Brakes: ${calculation.profitability.costs.brakeWear.toFixed(0)} • 
                          Maint: ${calculation.profitability.costs.maintenance.toFixed(0)}
                        </div>
                      </div>
                      <div className={`bg-white dark:bg-slate-800 rounded-lg p-4 border-2 ${
                        calculation.profitability.trueProfit > 150 
                          ? 'border-green-500 dark:border-green-600' 
                          : calculation.profitability.trueProfit > 50
                          ? 'border-amber-500 dark:border-amber-600'
                          : 'border-red-500 dark:border-red-600'
                      }`}>
                        <div className="text-sm text-muted-foreground mb-1">True Profit</div>
                        <div className={`text-2xl font-bold ${
                          calculation.profitability.trueProfit > 150 
                            ? 'text-green-700 dark:text-green-400' 
                            : calculation.profitability.trueProfit > 50
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}>
                          ${calculation.profitability.trueProfit.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          ${calculation.profitability.profitPerMile.toFixed(2)}/mile
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      <div>
                        <div className="text-sm font-medium text-foreground mb-1">Recommendation</div>
                        <Badge 
                          variant={
                            calculation.profitability.recommendation === 'ACCEPT' ? 'default' :
                            calculation.profitability.recommendation === 'COUNTER' ? 'outline' : 'destructive'
                          }
                          className={
                            calculation.profitability.recommendation === 'ACCEPT' 
                              ? 'bg-green-500 hover:bg-green-600' :
                              calculation.profitability.recommendation === 'COUNTER'
                              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                              : ''
                          }
                        >
                          {calculation.profitability.recommendation}
                        </Badge>
                      </div>
                      {calculation.profitability.recommendation === 'COUNTER' && (
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Suggested Rate</div>
                          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                            ${calculation.profitability.recommendedRate.toFixed(2)}/mile
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Fuel & Brake Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm">Fuel Consumption Impact</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Adjusted MPG:</span>
                            <span className="font-medium">{calculation.profitability.breakdown.mpgAdjusted.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Gallons Used:</span>
                            <span className="font-medium">{calculation.profitability.breakdown.gallonsUsed.toFixed(1)} gal</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Weight Impact:</span>
                            <span className="font-medium text-amber-600 dark:text-amber-400">
                              {calculation.profitability.breakdown.weightImpact}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm">Brake Wear Impact</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Brake Cost:</span>
                            <span className="font-medium">${calculation.profitability.costs.brakeWear.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Pad Life Remaining:</span>
                            <span className="font-medium">{calculation.profitability.breakdown.brakePadEstimate.toLocaleString()} mi</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Cost per Mile:</span>
                            <span className="font-medium">${calculation.terrain_intelligence?.weight_impact?.brake_wear_per_mile || '0.00'}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Overall Status */}
              <Card
                className={`border-2 ${
                  calculation.is_legal
                    ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800"
                    : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
                }`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      {calculation.is_legal ? (
                        <CheckCircle className="w-8 h-8 text-green-500 mr-3" />
                      ) : (
                        <AlertTriangle className="w-8 h-8 text-red-500 mr-3" />
                      )}
                      <div>
                        <h3
                          className={`text-lg font-semibold ${
                            calculation.is_legal
                              ? "text-green-800 dark:text-green-300"
                              : "text-red-800 dark:text-red-300"
                          }`}
                        >
                          {calculation.is_legal
                            ? "Legal Weight Distribution"
                            : "Overweight Warning"}
                        </h3>
                        <p
                          className={`text-sm ${
                            calculation.is_legal
                              ? "text-green-600 dark:text-green-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          Total Weight: {calculation.total_weight.toLocaleString()} lbs
                          {calculation.available_capacity > 0 && (
                            <> • Available Capacity: {calculation.available_capacity.toLocaleString()} lbs</>
                          )}
                        </p>
                      </div>
                    </div>
                    <Badge variant={calculation.is_legal ? "default" : "destructive"}>
                      {calculation.is_legal ? "LEGAL" : "OVERWEIGHT"}
                    </Badge>
                  </div>

                  {/* Warnings */}
                  {calculation.warnings.length > 0 && (
                    <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                      <h4 className="font-medium text-red-800 dark:text-red-300 mb-2">
                        DOT Violations:
                      </h4>
                      <ul className="list-disc list-inside space-y-1">
                        {calculation.warnings.map((warning, index) => (
                          <li key={index} className="text-sm text-red-700 dark:text-red-400">
                            {warning}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Load Positioning Recommendations - NEW FEATURE */}
              {calculation.recommendations &&
                calculation.recommendations.length > 0 && (
                  <LoadPositioningCard
                    recommendations={calculation.recommendations}
                  />
                )}

              {/* Available Capacity Card - ENHANCED */}
              <CapacityCard calculation={calculation} />

              {/* Axle Weight Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Steer Axle */}
                <AxleCard
                  name="Steer Axle"
                  weight={calculation.steer_axle}
                  limit={calculation.limits.steer}
                  icon={<Truck className="w-5 h-5" />}
                  color="blue"
                  legalStatus={getAxleLegalStatus(
                    calculation.steer_axle,
                    calculation.limits.steer,
                  )}
                />

                {/* Drive Axles */}
                <AxleCard
                  name="Drive Axles"
                  weight={calculation.drive_axles}
                  limit={calculation.limits.drive}
                  icon={<Weight className="w-5 h-5" />}
                  color="green"
                  legalStatus={getAxleLegalStatus(
                    calculation.drive_axles,
                    calculation.limits.drive,
                  )}
                />

                {/* Trailer Axles */}
                <AxleCard
                  name="Trailer Axles"
                  weight={calculation.trailer_axles}
                  limit={calculation.limits.trailer}
                  icon={<Weight className="w-5 h-5" />}
                  color="purple"
                  legalStatus={getAxleLegalStatus(
                    calculation.trailer_axles,
                    calculation.limits.trailer,
                  )}
                />
              </div>

              {/* Visual Weight Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>Weight Distribution Visualization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <WeightBar
                      label="Steer Axle"
                      weight={calculation.steer_axle}
                      limit={calculation.limits.steer}
                      color="bg-blue-500"
                    />
                    <WeightBar
                      label="Drive Axles"
                      weight={calculation.drive_axles}
                      limit={calculation.limits.drive}
                      color="bg-green-500"
                    />
                    <WeightBar
                      label="Trailer Axles"
                      weight={calculation.trailer_axles}
                      limit={calculation.limits.trailer}
                      color="bg-purple-500"
                    />
                  </div>

                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium text-foreground mb-2">
                      Calculation Details
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Cargo Weight:</span>
                        <div className="font-medium text-foreground">
                          {calculation.cargo_weight.toLocaleString()} lbs
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Empty Truck:</span>
                        <div className="font-medium text-foreground">30,000 lbs</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Total Weight:</span>
                        <div className="font-medium text-foreground">
                          {calculation.total_weight.toLocaleString()} lbs
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Legal Limit:</span>
                        <div className="font-medium text-foreground">80,000 lbs</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

// Helper function to determine axle legal status
function getAxleLegalStatus(weight, limit) {
  const percentage = (weight / limit) * 100;
  if (percentage > 100) return "overweight";
  if (percentage > 90) return "warning";
  return "legal";
}

// Load Positioning Recommendations Card - Updated with shadcn
function LoadPositioningCard({ recommendations }) {
  return (
    <Card className="bg-blue-50 border-2 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800">
      <CardContent className="p-6">
        <div className="flex items-start">
          <Zap className="w-6 h-6 text-blue-600 dark:text-blue-400 mr-3 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300 mb-2">
              Load Positioning Recommendations
            </h3>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="flex items-center p-3 bg-card rounded-lg border border-blue-100 dark:border-blue-800"
                >
                  <div className="flex items-center space-x-2 mr-4">
                    {rec.action === "move_forward" && (
                      <ArrowUp className="w-5 h-5 text-orange-600" />
                    )}
                    {rec.action === "move_backward" && (
                      <ArrowDown className="w-5 h-5 text-purple-600" />
                    )}
                    {rec.action === "redistribute" && (
                      <Weight className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-blue-800 dark:text-blue-300 font-medium">{rec.message}</p>
                    <p className="text-blue-600 dark:text-blue-400 text-sm mt-1">{rec.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Enhanced Capacity Card - Updated with shadcn
function CapacityCard({ calculation }) {
  const capacityPercentage = ((80000 - calculation.total_weight) / 80000) * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Info className="w-5 h-5 text-blue-600 mr-2" />
          Capacity Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="text-2xl font-bold text-green-700 dark:text-green-400">
              {calculation.available_capacity.toLocaleString()}
            </div>
            <div className="text-sm text-green-600 dark:text-green-500">Available Capacity (lbs)</div>
          </div>

          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="text-2xl font-bold text-blue-700 dark:text-blue-400">
              {capacityPercentage.toFixed(1)}%
            </div>
            <div className="text-sm text-blue-600 dark:text-blue-500">Remaining Capacity</div>
          </div>

          <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <div className="text-2xl font-bold text-purple-700 dark:text-purple-400">
              ${(calculation.available_capacity * 0.8).toLocaleString()}
            </div>
            <div className="text-sm text-purple-600 dark:text-purple-500">
              Potential Revenue ($0.80/lb)
            </div>
          </div>
        </div>

        {calculation.available_capacity < 5000 && (
          <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-amber-800 dark:text-amber-300 text-sm">
              Low remaining capacity. Consider maximizing load to improve revenue per mile.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Enhanced Axle Weight Card Component - Updated with dark mode
function AxleCard({ name, weight, limit, icon, color, legalStatus }) {
  const percentage = (weight / limit) * 100;
  const isOverweight = percentage > 100;
  const isNearLimit = percentage > 90;

  const getColorClasses = () => {
    if (legalStatus === "overweight") return "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20";
    if (legalStatus === "warning") return "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20";
    return "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20";
  };

  const getIconColor = () => {
    switch (color) {
      case "blue": return "bg-blue-500";
      case "green": return "bg-green-500";
      case "purple": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusBadge = () => {
    if (legalStatus === "overweight")
      return <Badge variant="destructive">OVERWEIGHT</Badge>;
    if (legalStatus === "warning")
      return <Badge variant="outline" className="border-amber-500 text-amber-600 dark:text-amber-400">NEAR LIMIT</Badge>;
    return <Badge variant="outline" className="border-green-500 text-green-600 dark:text-green-400">LEGAL</Badge>;
  };

  return (
    <Card className={`border-2 ${getColorClasses()}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">{name}</h3>
          <div className={`p-2 rounded-full ${getIconColor()} text-white`}>
            {icon}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-2xl font-bold text-foreground">
              {weight.toLocaleString()}
            </span>
            <span className="text-sm text-muted-foreground">lbs</span>
          </div>

          <div className="text-sm text-muted-foreground">
            Limit: {limit.toLocaleString()} lbs
          </div>

          <div className="w-full bg-muted rounded-full h-3 mt-2">
            <div
              className={`h-3 rounded-full transition-all ${
                isOverweight ? "bg-red-500" : isNearLimit ? "bg-amber-500" : getIconColor()
              }`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            ></div>
          </div>

          <div className="flex justify-between items-center">
            <div className="text-xs text-muted-foreground">
              {percentage.toFixed(1)}% of limit
              {percentage > 100 && (
                <span className="text-red-600 dark:text-red-400 font-medium ml-2">
                  ({weight - limit} lbs over)
                </span>
              )}
            </div>
            {getStatusBadge()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Enhanced Weight Bar Component - Updated with dark mode
function WeightBar({ label, weight, limit, color }) {
  const percentage = (weight / limit) * 100;
  const isOverweight = percentage > 100;
  const isWarning = percentage > 90;

  return (
    <div>
      <div className="flex justify-between text-sm mb-2">
        <span className="font-medium text-foreground">{label}</span>
        <div className="flex items-center space-x-2">
          <span
            className={`${isOverweight ? "text-red-600 dark:text-red-400" : isWarning ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}
          >
            {weight.toLocaleString()} / {limit.toLocaleString()} lbs
          </span>
          {isOverweight && (
            <Badge variant="destructive" className="text-xs px-1">OVER</Badge>
          )}
          {!isOverweight && isWarning && (
            <Badge variant="outline" className="text-xs px-1 border-amber-500 text-amber-600 dark:text-amber-400">WARN</Badge>
          )}
          {!isOverweight && !isWarning && (
            <Badge variant="outline" className="text-xs px-1 border-green-500 text-green-600 dark:text-green-400">OK</Badge>
          )}
        </div>
      </div>
      <div className="w-full bg-muted rounded-full h-4">
        <div
          className={`h-4 rounded-full transition-all ${
            isOverweight ? "bg-red-500" : isWarning ? "bg-amber-500" : color
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        ></div>
      </div>
      <div className="text-xs text-muted-foreground mt-1">
        {percentage.toFixed(1)}% capacity
        {percentage > 100 && (
          <span className="text-red-600 dark:text-red-400 font-medium ml-2">
            OVERWEIGHT BY {(weight - limit).toLocaleString()} LBS
          </span>
        )}
      </div>
    </div>
  );
}
