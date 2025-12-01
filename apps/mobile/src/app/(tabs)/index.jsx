import React, { useState, useEffect } from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/utils/auth/useAuth";
import {
  Truck,
  AlertTriangle,
  AlertCircle,
  Mountain,
  Gauge,
  Fuel,
  Weight,
  Thermometer,
  Activity,
  Zap,
  Clock,
} from "lucide-react-native";

export default function TruckDashboard() {
  const insets = useSafeAreaInsets();
  const { auth, isReady, signIn } = useAuth();
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [trucks, setTrucks] = useState([]);
  const [telemetryData, setTelemetryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isReady && auth) {
      fetchTrucks();
    } else if (isReady && !auth) {
      setLoading(false);
    }
  }, [isReady, auth]);

  useEffect(() => {
    if (selectedTruck) {
      fetchTelemetryData(selectedTruck.id);
      const interval = setInterval(() => {
        fetchTelemetryData(selectedTruck.id);
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [selectedTruck]);

  const fetchTrucks = async () => {
    try {
      const response = await fetch("/api/trucks");
      if (!response.ok) {
        throw new Error(`Error fetching trucks: ${response.status}`);
      }
      const trucksData = await response.json();
      setTrucks(trucksData);
      if (trucksData.length > 0) {
        setSelectedTruck(
          trucksData.find((truck) => truck.is_active) || trucksData[0],
        );
      }
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch trucks:", error);
      Alert.alert("Error", "Failed to load fleet data");
      setLoading(false);
    }
  };

  const fetchTelemetryData = async (truckId) => {
    try {
      const response = await fetch(`/api/telemetry/${truckId}`);
      if (!response.ok) {
        throw new Error(`Error fetching telemetry: ${response.status}`);
      }
      const data = await response.json();
      setTelemetryData(data);
    } catch (error) {
      console.error("Failed to fetch telemetry:", error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrucks();
    if (selectedTruck) {
      await fetchTelemetryData(selectedTruck.id);
    }
    setRefreshing(false);
  };

  // Show loading state while checking authentication
  if (!isReady || loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFC",
          paddingTop: insets.top,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <StatusBar style="dark" />
        <Activity size={32} color="#2563EB" />
        <Text style={{ marginTop: 16, fontSize: 16, color: "#64748B" }}>
          Loading TruckIQ...
        </Text>
      </View>
    );
  }

  // If user is not authenticated, show sign in prompt
  if (!auth) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#1E40AF",
          paddingTop: insets.top,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
      >
        <StatusBar style="light" />
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 16,
            padding: 24,
            alignItems: "center",
            maxWidth: 320,
            width: "100%",
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "#2563EB",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <Truck size={32} color="white" />
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              color: "#1F2937",
              marginBottom: 8,
            }}
          >
            Welcome to TruckIQ
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            Sign in to access your fleet dashboard and real-time truck data.
          </Text>
          <TouchableOpacity
            onPress={() => signIn()}
            style={{
              backgroundColor: "#2563EB",
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 8,
              width: "100%",
            }}
          >
            <Text
              style={{
                color: "white",
                fontSize: 16,
                fontWeight: "600",
                textAlign: "center",
              }}
            >
              Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const criticalAlerts =
    telemetryData?.alerts?.filter((alert) => alert.priority === "critical") ||
    [];
  const highAlerts =
    telemetryData?.alerts?.filter((alert) => alert.priority === "high") || [];

  return (
    <View
      style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: insets.top }}
    >
      <StatusBar style="dark" />

      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: "white",
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Image
            source="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            style={{ width: 40, height: 40 }}
            transition={100}
          />
        </View>

        {trucks.length > 0 && selectedTruck && (
          <View
            style={{
              backgroundColor: "#F3F4F6",
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: "500", color: "#374151" }}>
              {selectedTruck.nickname}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Critical Alert Banner */}
        {criticalAlerts.length > 0 && (
          <View
            style={{
              backgroundColor: "#FEF2F2",
              borderLeftWidth: 4,
              borderLeftColor: "#EF4444",
              padding: 16,
              margin: 16,
              borderRadius: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <AlertCircle size={20} color="#EF4444" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#B91C1C",
                  marginLeft: 8,
                }}
              >
                CRITICAL ALERTS - IMMEDIATE ACTION REQUIRED
              </Text>
            </View>
            <View style={{ marginTop: 8 }}>
              {criticalAlerts.map((alert, index) => (
                <View key={index} style={{ marginTop: 4 }}>
                  <Text style={{ fontSize: 12, color: "#B91C1C" }}>
                    {alert.message}: {alert.value} - {alert.recommendation}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* High Priority Alert Banner */}
        {highAlerts.length > 0 && (
          <View
            style={{
              backgroundColor: "#FFFBEB",
              borderLeftWidth: 4,
              borderLeftColor: "#F59E0B",
              padding: 16,
              margin: 16,
              borderRadius: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <AlertTriangle size={20} color="#F59E0B" />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: "#D97706",
                  marginLeft: 8,
                }}
              >
                Smart Alerts - Grade Intelligence
              </Text>
            </View>
            <View style={{ marginTop: 8 }}>
              {highAlerts.map((alert, index) => (
                <View key={index} style={{ marginTop: 4 }}>
                  <Text style={{ fontSize: 12, color: "#D97706" }}>
                    {alert.message} - {alert.recommendation}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Metrics Grid */}
        <View style={{ padding: 16 }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
            }}
          >
            {/* Current Grade */}
            <MetricCard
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
              icon={<Mountain size={20} color="white" />}
              iconColor="#6366F1"
            />

            {/* Speed */}
            <MetricCard
              title="Current Speed"
              value={
                telemetryData ? `${Math.round(telemetryData.speed)} mph` : "--"
              }
              subtitle="Monitoring for grade impact"
              icon={<Gauge size={20} color="white" />}
              iconColor="#3B82F6"
            />

            {/* Fuel Efficiency */}
            <MetricCard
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
              icon={<Fuel size={20} color="white" />}
              iconColor="#10B981"
            />

            {/* Total Weight */}
            <MetricCard
              title="Total Weight"
              value={
                telemetryData
                  ? `${Math.round(telemetryData.total_weight / 1000)}K lbs`
                  : "--"
              }
              subtitle="Legal limit: 80K lbs"
              icon={<Weight size={20} color="white" />}
              iconColor="#8B5CF6"
              status={
                telemetryData?.total_weight > 80000 ? "warning" : "normal"
              }
            />

            {/* Brake Temperature */}
            <MetricCard
              title="Brake Temperature"
              value={
                telemetryData
                  ? `${Math.round(telemetryData.brake_temp)}°F`
                  : "--"
              }
              subtitle={
                telemetryData?.grade_intelligence
                  ? `Max predicted: ${telemetryData.grade_intelligence.max_predicted_brake_temp}°F`
                  : "Safe range: <200°F"
              }
              icon={<Thermometer size={20} color="white" />}
              iconColor="#EF4444"
              status={
                telemetryData?.grade_intelligence?.max_predicted_brake_temp >
                250
                  ? "critical"
                  : telemetryData?.brake_temp > 200
                    ? "warning"
                    : "normal"
              }
            />

            {/* Engine RPM */}
            <MetricCard
              title="Engine RPM"
              value={
                telemetryData ? Math.round(telemetryData.engine_rpm) : "--"
              }
              subtitle="Engine performance"
              icon={<Activity size={20} color="white" />}
              iconColor="#F59E0B"
            />
          </View>

          {/* Grade Intelligence Card */}
          {telemetryData?.grade_intelligence && (
            <GradeIntelligenceCard
              gradeData={telemetryData.grade_intelligence}
            />
          )}

          {/* Brake Temperature Prediction */}
          {telemetryData?.grade_intelligence?.brake_temperature_predictions && (
            <BrakeTemperaturePredictionCard
              predictions={
                telemetryData.grade_intelligence.brake_temperature_predictions
              }
              currentTemp={telemetryData.brake_temp}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// Metric Card Component
function MetricCard({
  title,
  value,
  subtitle,
  icon,
  iconColor,
  status = "normal",
}) {
  const getStatusColor = () => {
    switch (status) {
      case "warning":
        return { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" };
      case "critical":
        return { backgroundColor: "#FEE2E2", borderColor: "#EF4444" };
      default:
        return { backgroundColor: "white", borderColor: "transparent" };
    }
  };

  return (
    <View
      style={{
        width: "48%",
        backgroundColor: getStatusColor().backgroundColor,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: getStatusColor().borderColor,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 12,
        }}
      >
        <Text
          style={{
            fontSize: 10,
            fontWeight: "600",
            color: "#64748B",
            textTransform: "uppercase",
            letterSpacing: 0.5,
            flex: 1,
          }}
        >
          {title}
        </Text>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: iconColor,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {icon}
        </View>
      </View>

      <Text
        style={{
          fontSize: 20,
          fontWeight: "600",
          color: "#334155",
          marginBottom: 4,
        }}
      >
        {value}
      </Text>

      <Text style={{ fontSize: 12, color: "#64748B", lineHeight: 16 }}>
        {subtitle}
      </Text>
    </View>
  );
}

// Grade Intelligence Card
function GradeIntelligenceCard({ gradeData }) {
  const upcomingGrades = gradeData.upcoming_grades.slice(0, 6);

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginTop: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Zap size={12} color="#64748B" />
          <Text
            style={{
              fontSize: 10,
              fontWeight: "600",
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginLeft: 4,
            }}
          >
            Grade Intelligence
          </Text>
        </View>
      </View>

      <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 12 }}>
        Next 3 miles:
      </Text>

      {upcomingGrades.map((segment, index) => {
        const isSignificant = Math.abs(segment.grade_percentage) >= 3;
        const gradeType =
          segment.grade_percentage > 0
            ? "climb"
            : segment.grade_percentage < 0
              ? "descent"
              : "level";

        return (
          <View
            key={index}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ fontSize: 12, color: "#64748B", marginRight: 8 }}>
                {segment.mile.toFixed(1)} mi
              </Text>
              {isSignificant && (
                <View
                  style={{
                    paddingHorizontal: 4,
                    paddingVertical: 2,
                    borderRadius: 4,
                    backgroundColor:
                      gradeType === "climb"
                        ? "#FED7AA"
                        : gradeType === "descent"
                          ? "#FECACA"
                          : "#F3F4F6",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      color:
                        gradeType === "climb"
                          ? "#C2410C"
                          : gradeType === "descent"
                            ? "#B91C1C"
                            : "#374151",
                    }}
                  >
                    {gradeType}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: isSignificant
                  ? gradeType === "descent"
                    ? "#DC2626"
                    : "#EA580C"
                  : "#334155",
              }}
            >
              {segment.grade_percentage > 0 ? "+" : ""}
              {segment.grade_percentage}%
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Brake Temperature Prediction Card
function BrakeTemperaturePredictionCard({ predictions, currentTemp }) {
  const maxTemp = Math.max(...predictions.map((p) => p.predicted_brake_temp));
  const criticalPredictions = predictions.filter(
    (p) => p.predicted_brake_temp > 250,
  );

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginTop: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Clock size={12} color="#64748B" />
          <Text
            style={{
              fontSize: 10,
              fontWeight: "600",
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: 0.5,
              marginLeft: 4,
            }}
          >
            Brake Temp Prediction
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 14, color: "#64748B" }}>
          Current Temperature:
        </Text>
        <Text style={{ fontSize: 14, fontWeight: "600", color: "#334155" }}>
          {Math.round(currentTemp)}°F
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <Text style={{ fontSize: 14, color: "#64748B" }}>Max Predicted:</Text>
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color:
              maxTemp > 250 ? "#DC2626" : maxTemp > 200 ? "#D97706" : "#059669",
          }}
        >
          {Math.round(maxTemp)}°F
        </Text>
      </View>

      {criticalPredictions.length > 0 && (
        <View
          style={{
            backgroundColor: "#FEF2F2",
            borderLeftWidth: 2,
            borderLeftColor: "#EF4444",
            padding: 8,
            borderRadius: 4,
            marginTop: 12,
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: "#B91C1C" }}>
            ⚠️ Critical temp predicted at {criticalPredictions[0].mile} miles
          </Text>
        </View>
      )}
    </View>
  );
}
