import {
  Mountain,
  Gauge,
  Fuel,
  Weight,
  Thermometer,
  Activity,
  Wind,
  MapPin,
  Sparkles,
} from "lucide-react";
import { MetricCard } from "./Cards/MetricCard";
import { FuelManagementCard } from "./Cards/FuelManagementCard";
import { FuelStationsCard } from "./Cards/FuelStationsCard";
import { CostAnalysisCard } from "./Cards/CostAnalysisCard";
import { GradeIntelligenceCard } from "./Cards/GradeIntelligenceCard";
import { WeightDistributionCard } from "./Cards/WeightDistributionCard";
import { BrakeTemperaturePredictionCard } from "./Cards/BrakeTemperaturePredictionCard";
import { EngineDiagnosticsCard } from "./Cards/EngineDiagnosticsCard";
import { TruckLocationMapCard } from "./Cards/TruckLocationMapCard";
import { WeatherCard } from "./Cards/WeatherCard";
import { IntegrationStatusCard } from "./Cards/IntegrationStatusCard";
import { FuelCardWidget } from "./Cards/FuelCardWidget";
import { LiveTripCard } from "./Cards/LiveTripCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WobbleCard } from "@/components/aceternity/wobble-card";
import { useDashboardPreferences } from "@/hooks/useDashboardPreferences";

export function DashboardGrid({
  telemetryData,
  fuelData,
  selectedTruck,
  activeDropdown,
  handleDropdownClick,
}) {
  const { isCardVisible, isLoaded } = useDashboardPreferences();

  // Don't render until preferences are loaded to avoid flash
  if (!isLoaded) {
    return null;
  }
  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Map Card - Full width hero section */}
      <section>
        <Card className="overflow-hidden border-0 shadow-md">
          <TruckLocationMapCard
            telemetryData={telemetryData}
            selectedTruck={selectedTruck}
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
          />
        </Card>
      </section>

      {/* Primary Metrics Strip - 2x2 on mobile, 4-column on desktop */}
      {isCardVisible("metric-grade") ||
      isCardVisible("metric-speed") ||
      isCardVisible("metric-fuel-efficiency") ||
      isCardVisible("metric-weight") ? (
        <section>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Current Grade Intelligence */}
            {isCardVisible("metric-grade") && (
              <MetricCard
                cardId="metric-grade"
            title="Current Grade"
            value={
              telemetryData
                ? `${telemetryData.grade_percentage?.toFixed(1)}%`
                : "--"
            }
            subtitle={
              telemetryData?.grade_intelligence?.next_significant_grade
                ? `Next: ${telemetryData.grade_intelligence.next_significant_grade.grade_percentage}% in ${telemetryData.grade_intelligence.next_significant_grade.mile} mi`
                : "Level grade ahead"
            }
            icon={<Mountain className="w-5 h-5" />}
            iconColor="bg-indigo-500"
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "View Grade Profile",
                action: () => console.log("Grade profile"),
              },
              {
                label: "Export Data",
                action: () => console.log("Export grade data"),
              },
              {
                label: "Set Alerts",
                action: () => console.log("Grade alerts"),
              },
            ]}
              />
            )}

            {/* Speed & Location */}
            {isCardVisible("metric-speed") && (
              <MetricCard
                cardId="metric-speed"
            title="Current Speed"
            value={telemetryData ? `${Math.round(telemetryData.speed)} mph` : "--"}
            subtitle="Monitoring for grade impact"
            icon={<Gauge className="w-5 h-5" />}
            iconColor="bg-blue-500"
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Speed History",
                action: () => console.log("Speed history"),
              },
              {
                label: "Set Speed Limits",
                action: () => console.log("Speed limits"),
              },
              {
                label: "Efficiency Analysis",
                action: () => console.log("Speed efficiency"),
              },
            ]}
              />
            )}

            {/* Fuel Efficiency with Prediction */}
            {isCardVisible("metric-fuel-efficiency") && (
              <MetricCard
                cardId="metric-fuel-efficiency"
            title="Fuel Efficiency"
            value={
              telemetryData
                ? `${telemetryData.fuel_efficiency?.toFixed(1)} MPG`
                : "--"
            }
            subtitle={
              telemetryData?.grade_intelligence
                ? `Predicted: ${telemetryData.grade_intelligence.average_predicted_efficiency?.toFixed(1)} MPG avg`
                : "Real-time calculation"
            }
            icon={<Fuel className="w-5 h-5" />}
            iconColor="bg-green-500"
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Efficiency Trends",
                action: () => console.log("Efficiency trends"),
              },
              {
                label: "Compare Routes",
                action: () => console.log("Route comparison"),
              },
              {
                label: "Optimization Tips",
                action: () => console.log("Fuel tips"),
              },
            ]}
              />
            )}

            {/* Total Weight */}
            {isCardVisible("metric-weight") && (
              <MetricCard
                cardId="metric-weight"
            title="Total Weight"
            value={
              telemetryData
                ? `${Math.round(telemetryData.total_weight / 1000)}K lbs`
                : "--"
            }
            subtitle="Legal limit: 80K lbs"
            icon={<Weight className="w-5 h-5" />}
            iconColor="bg-purple-500"
            status={telemetryData?.total_weight > 80000 ? "warning" : "normal"}
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Weight Calculator",
                action: () => (window.location.href = "/weight-calculator"),
              },
              {
                label: "Load History",
                action: () => console.log("Load history"),
              },
              {
                label: "DOT Compliance",
                action: () => console.log("DOT compliance"),
              },
            ]}
              />
            )}
          </div>
        </section>
      ) : null}

      {/* Intelligence Section - 2-column on desktop with Wobble effect */}
      {isCardVisible("ai-live-trip") ||
      isCardVisible("ai-grade-intelligence") ||
      isCardVisible("ai-brake-prediction") ? (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide">
              AI Intelligence
            </h2>
            <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20">
              Live
            </Badge>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Live Trip Card - Real-time ELD trip progress */}
            {isCardVisible("ai-live-trip") && <LiveTripCard />}

            {/* Grade Intelligence Card - with Wobble effect */}
            {isCardVisible("ai-grade-intelligence") &&
              telemetryData?.grade_intelligence && (
                <WobbleCard containerClassName="h-full">
                  <GradeIntelligenceCard
                    gradeData={telemetryData.grade_intelligence}
                    activeDropdown={activeDropdown}
                    onDropdownClick={handleDropdownClick}
                  />
                </WobbleCard>
              )}

            {/* Brake Temperature Prediction Chart - with Wobble effect */}
            {isCardVisible("ai-brake-prediction") &&
              telemetryData?.grade_intelligence?.brake_temperature_predictions && (
                <WobbleCard containerClassName="h-full">
                  <BrakeTemperaturePredictionCard
                    predictions={
                      telemetryData.grade_intelligence.brake_temperature_predictions
                    }
                    currentTemp={telemetryData.brake_temp}
                    activeDropdown={activeDropdown}
                    onDropdownClick={handleDropdownClick}
                  />
                </WobbleCard>
              )}
          </div>
        </section>
      ) : null}

      {/* Secondary Metrics - 2x3 grid on mobile, 3-column on desktop */}
      {isCardVisible("metric-brake-temp") ||
      isCardVisible("metric-engine-rpm") ||
      isCardVisible("metric-air-pressure") ||
      isCardVisible("metric-location") ||
      isCardVisible("card-weight-distribution") ||
      isCardVisible("card-engine-diagnostics") ? (
        <section>
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
            Vehicle Telemetry
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {/* Brake Temperature with Prediction */}
            {isCardVisible("metric-brake-temp") && (
              <MetricCard
                cardId="metric-brake-temp"
            title="Brake Temperature"
            value={
              telemetryData ? `${Math.round(telemetryData.brake_temp)}°F` : "--"
            }
            subtitle={
              telemetryData?.grade_intelligence
                ? `Max predicted: ${telemetryData.grade_intelligence.max_predicted_brake_temp}°F`
                : "Safe range: <200°F"
            }
            icon={<Thermometer className="w-5 h-5" />}
            iconColor="bg-red-500"
            status={
              telemetryData?.grade_intelligence?.max_predicted_brake_temp > 250
                ? "critical"
                : telemetryData?.brake_temp > 200
                  ? "warning"
                  : "normal"
            }
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Brake Predictions",
                action: () => console.log("Brake predictions"),
              },
              {
                label: "Maintenance Log",
                action: () => console.log("Brake maintenance"),
              },
              {
                label: "Safety Alerts",
                action: () => console.log("Brake alerts"),
              },
            ]}
              />
            )}

            {/* Engine RPM */}
            {isCardVisible("metric-engine-rpm") && (
              <MetricCard
                cardId="metric-engine-rpm"
            title="Engine RPM"
            value={telemetryData ? Math.round(telemetryData.engine_rpm) : "--"}
            subtitle="Engine performance"
            icon={<Activity className="w-5 h-5" />}
            iconColor="bg-orange-500"
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Engine Performance",
                action: () => console.log("Engine performance"),
              },
              { label: "RPM Trends", action: () => console.log("RPM trends") },
              {
                label: "Maintenance Schedule",
                action: () => console.log("Engine maintenance"),
              },
            ]}
              />
            )}

            {/* Air Pressure */}
            {isCardVisible("metric-air-pressure") && (
              <MetricCard
                cardId="metric-air-pressure"
            title="Air Pressure"
            value={
              telemetryData
                ? `${Math.round(telemetryData.air_pressure_primary)} PSI`
                : "--"
            }
            subtitle="Primary air system"
            icon={<Wind className="w-5 h-5" />}
            iconColor="bg-cyan-500"
            status={
              telemetryData?.air_pressure_primary < 90 ? "critical" : "normal"
            }
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              {
                label: "Air System Status",
                action: () => console.log("Air system"),
              },
              {
                label: "Pressure History",
                action: () => console.log("Pressure history"),
              },
              {
                label: "System Diagnostics",
                action: () => console.log("Air diagnostics"),
              },
            ]}
              />
            )}

            {/* Location Info */}
            {isCardVisible("metric-location") && (
              <MetricCard
                cardId="metric-location"
            title="Location"
            value="Los Angeles, CA"
            subtitle={telemetryData?.location_lat && telemetryData?.location_lng
              ? `${telemetryData.location_lat.toFixed(4)}, ${telemetryData.location_lng.toFixed(4)}`
              : "No location data"}
            icon={<MapPin className="w-5 h-5" />}
            iconColor="bg-indigo-500"
            activeDropdown={activeDropdown}
            onDropdownClick={handleDropdownClick}
            dropdownOptions={[
              { label: "View on Map", action: () => console.log("View map") },
              {
                label: "Route History",
                action: () => console.log("Route history"),
              },
              {
                label: "Nearby Services",
                action: () => console.log("Nearby services"),
              },
            ]}
              />
            )}

            {/* Weight Distribution */}
            {isCardVisible("card-weight-distribution") &&
              telemetryData && (
                <WeightDistributionCard
                  telemetryData={telemetryData}
                  activeDropdown={activeDropdown}
                  onDropdownClick={handleDropdownClick}
                />
              )}

            {/* Engine Diagnostics */}
            {isCardVisible("card-engine-diagnostics") &&
              telemetryData && (
                <EngineDiagnosticsCard
                  telemetryData={telemetryData}
                  activeDropdown={activeDropdown}
                  onDropdownClick={handleDropdownClick}
                />
              )}
          </div>
        </section>
      ) : null}

      {/* Fuel & Cost Section - 3-column on desktop */}
      {isCardVisible("card-fuel-management") ||
      isCardVisible("card-fuel-stations") ||
      isCardVisible("card-cost-analysis") ? (
        <section>
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
            Fuel Management
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Fuel Management Card */}
            {isCardVisible("card-fuel-management") &&
              fuelData && (
                <FuelManagementCard
                  fuelData={fuelData}
                  activeDropdown={activeDropdown}
                  onDropdownClick={handleDropdownClick}
                />
              )}

            {/* Fuel Stations Card */}
            {isCardVisible("card-fuel-stations") &&
              fuelData && (
                <FuelStationsCard
                  fuelData={fuelData}
                  activeDropdown={activeDropdown}
                  onDropdownClick={handleDropdownClick}
                />
              )}

            {/* Cost Analysis Card */}
            {isCardVisible("card-cost-analysis") &&
              fuelData && (
                <CostAnalysisCard
                  fuelData={fuelData}
                  activeDropdown={activeDropdown}
                  onDropdownClick={handleDropdownClick}
                />
              )}
          </div>
        </section>
      ) : null}

      {/* Weather & Integrations Section */}
      {isCardVisible("card-weather") ||
      isCardVisible("card-integration-status") ||
      isCardVisible("card-fuel-card-widget") ? (
        <section>
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide mb-4">
            Conditions & Integrations
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isCardVisible("card-weather") && (
              <Card>
                <WeatherCard location="Los Angeles" />
              </Card>
            )}
            {isCardVisible("card-integration-status") && <IntegrationStatusCard />}
            {isCardVisible("card-fuel-card-widget") && <FuelCardWidget />}
          </div>
        </section>
      ) : null}
    </div>
  );
}
