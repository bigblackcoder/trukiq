import React, { useState, useEffect } from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Fuel,
  Navigation,
  DollarSign,
  MapPin,
  Star,
  TrendingUp,
  TrendingDown,
  Clock,
  Gauge,
} from "lucide-react-native";

export default function FuelManagement() {
  const insets = useSafeAreaInsets();
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [trucks, setTrucks] = useState([]);
  const [fuelData, setFuelData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchTrucks();
  }, []);

  useEffect(() => {
    if (selectedTruck) {
      fetchFuelData(selectedTruck.id);
      const interval = setInterval(() => {
        fetchFuelData(selectedTruck.id);
      }, 5000); // Update every 5 seconds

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

  const fetchFuelData = async (truckId) => {
    try {
      const response = await fetch(`/api/fuel?truck_id=${truckId}`);
      if (!response.ok) {
        throw new Error(`Error fetching fuel data: ${response.status}`);
      }
      const data = await response.json();
      setFuelData(data);
    } catch (error) {
      console.error("Failed to fetch fuel data:", error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrucks();
    if (selectedTruck) {
      await fetchFuelData(selectedTruck.id);
    }
    setRefreshing(false);
  };

  if (loading) {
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
        <Fuel size={32} color="#2563EB" />
        <Text style={{ marginTop: 16, fontSize: 16, color: "#64748B" }}>
          Loading fuel data...
        </Text>
      </View>
    );
  }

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
          <Fuel size={24} color="#2563EB" />
          <Text
            style={{
              fontSize: 20,
              fontWeight: "600",
              color: "#374151",
              marginLeft: 8,
            }}
          >
            Fuel Management
          </Text>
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
        {fuelData && (
          <View style={{ padding: 16 }}>
            {/* Fuel Status Card */}
            <FuelStatusCard fuelData={fuelData} />

            {/* Quick Actions */}
            <QuickActionsCard />

            {/* Fuel Stations */}
            <FuelStationsCard fuelData={fuelData} />

            {/* Efficiency Analysis */}
            <EfficiencyAnalysisCard fuelData={fuelData} />

            {/* Cost Analysis */}
            <CostAnalysisCard fuelData={fuelData} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// Fuel Status Card
function FuelStatusCard({ fuelData }) {
  const status = fuelData.current_status;
  const getFuelColor = () => {
    if (status.fuel_level_percent < 15) return "#EF4444";
    if (status.fuel_level_percent < 25) return "#F59E0B";
    return "#10B981";
  };

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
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
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: "#374151",
          }}
        >
          Current Fuel Status
        </Text>
        <View
          style={{
            backgroundColor: getFuelColor(),
            padding: 8,
            borderRadius: 8,
          }}
        >
          <Fuel size={16} color="white" />
        </View>
      </View>

      <View style={{ marginBottom: 16 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <Text style={{ fontSize: 32, fontWeight: "700", color: "#374151" }}>
            {status.fuel_level_percent}%
          </Text>
          <Text
            style={{ fontSize: 16, color: "#64748B", alignSelf: "flex-end" }}
          >
            {status.fuel_gallons} / {status.tank_capacity} gal
          </Text>
        </View>

        <View
          style={{
            width: "100%",
            height: 8,
            backgroundColor: "#E5E7EB",
            borderRadius: 4,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${status.fuel_level_percent}%`,
              height: "100%",
              backgroundColor: getFuelColor(),
            }}
          />
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingTop: 16,
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Range
          </Text>
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
            {status.range_miles} mi
          </Text>
        </View>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Efficiency
          </Text>
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
            {status.efficiency_mpg} MPG
          </Text>
        </View>
        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            In Range Stations
          </Text>
          <Text style={{ fontSize: 16, fontWeight: "600", color: "#10B981" }}>
            {fuelData.stations_in_range}
          </Text>
        </View>
      </View>

      {/* Fuel Alerts */}
      {fuelData.alerts.length > 0 && (
        <View
          style={{
            marginTop: 16,
            padding: 12,
            backgroundColor: "#FEF2F2",
            borderLeftWidth: 4,
            borderLeftColor: "#EF4444",
            borderRadius: 6,
          }}
        >
          {fuelData.alerts.map((alert, index) => (
            <Text key={index} style={{ fontSize: 12, color: "#B91C1C" }}>
              {alert.message}: {alert.recommendation}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

// Quick Actions Card
function QuickActionsCard() {
  const actions = [
    { label: "Find Stations", icon: Navigation, color: "#3B82F6" },
    { label: "Log Purchase", icon: DollarSign, color: "#10B981" },
    { label: "Route Planning", icon: MapPin, color: "#8B5CF6" },
    { label: "Track Efficiency", icon: TrendingUp, color: "#F59E0B" },
  ];

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          color: "#374151",
          marginBottom: 16,
        }}
      >
        Quick Actions
      </Text>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
        }}
      >
        {actions.map((action, index) => (
          <TouchableOpacity
            key={index}
            style={{
              alignItems: "center",
              flex: 1,
            }}
            onPress={() =>
              Alert.alert(action.label, `${action.label} feature coming soon`)
            }
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: `${action.color}20`,
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <action.icon size={24} color={action.color} />
            </View>
            <Text
              style={{
                fontSize: 11,
                textAlign: "center",
                color: "#64748B",
                fontWeight: "500",
              }}
            >
              {action.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// Fuel Stations Card
function FuelStationsCard({ fuelData }) {
  const stations = fuelData.fuel_stations.slice(0, 3);

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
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
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: "#374151",
          }}
        >
          Nearby Stations
        </Text>
        <TouchableOpacity>
          <Text style={{ fontSize: 14, color: "#2563EB", fontWeight: "500" }}>
            View All
          </Text>
        </TouchableOpacity>
      </View>

      {stations.map((station, index) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingVertical: 12,
            borderBottomWidth: index < stations.length - 1 ? 1 : 0,
            borderBottomColor: "#F1F5F9",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
                marginBottom: 2,
              }}
            >
              {station.name}
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 4,
              }}
            >
              <MapPin size={12} color="#64748B" />
              <Text style={{ fontSize: 12, color: "#64748B", marginLeft: 4 }}>
                {station.distance} mi
              </Text>
              {station.rating && (
                <>
                  <Star size={12} color="#F59E0B" style={{ marginLeft: 8 }} />
                  <Text
                    style={{ fontSize: 12, color: "#64748B", marginLeft: 2 }}
                  >
                    {station.rating}
                  </Text>
                </>
              )}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {station.amenities.slice(0, 2).map((amenity, idx) => (
                <Text
                  key={idx}
                  style={{
                    fontSize: 10,
                    color: "#64748B",
                    backgroundColor: "#F1F5F9",
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 4,
                    marginRight: 4,
                  }}
                >
                  {amenity}
                </Text>
              ))}
            </View>
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: "#374151",
                marginBottom: 2,
              }}
            >
              ${station.diesel_price}
            </Text>
            <Text
              style={{
                fontSize: 10,
                color: station.in_range ? "#10B981" : "#EF4444",
                fontWeight: "600",
              }}
            >
              {station.in_range ? "In Range" : "Out of Range"}
            </Text>
          </View>
        </View>
      ))}

      {/* Best Price Recommendation */}
      <View
        style={{
          marginTop: 12,
          padding: 12,
          backgroundColor: "#F0FDF4",
          borderRadius: 8,
        }}
      >
        <Text style={{ fontSize: 12, color: "#15803D", fontWeight: "600" }}>
          💡 Best Price: {fuelData.recommendations.cheapest_station.name} at $
          {fuelData.recommendations.cheapest_station.diesel_price}
        </Text>
      </View>
    </View>
  );
}

// Efficiency Analysis Card
function EfficiencyAnalysisCard({ fuelData }) {
  const efficiency = fuelData.efficiency_analysis;

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          color: "#374151",
          marginBottom: 16,
        }}
      >
        Efficiency Analysis
      </Text>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Current
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#374151" }}>
            {efficiency.current_mpg.toFixed(1)} MPG
          </Text>
        </View>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            At 55 mph
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#10B981" }}>
            {efficiency.predicted_efficiency.at_55mph.toFixed(1)} MPG
          </Text>
        </View>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            At 75 mph
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#EF4444" }}>
            {efficiency.predicted_efficiency.at_75mph.toFixed(1)} MPG
          </Text>
        </View>
      </View>

      <View
        style={{
          padding: 12,
          backgroundColor: "#FFFBEB",
          borderRadius: 6,
          marginBottom: 8,
        }}
      >
        <Text style={{ fontSize: 12, color: "#D97706" }}>
          💡 {efficiency.speed_impact}
        </Text>
      </View>

      <View
        style={{
          padding: 12,
          backgroundColor: "#F0F9FF",
          borderRadius: 6,
        }}
      >
        <Text style={{ fontSize: 12, color: "#0369A1" }}>
          📦 {efficiency.weight_impact}
        </Text>
      </View>
    </View>
  );
}

// Cost Analysis Card
function CostAnalysisCard({ fuelData }) {
  const cost = fuelData.cost_analysis;

  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          color: "#374151",
          marginBottom: 16,
        }}
      >
        Cost Analysis
      </Text>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Per 100 Miles
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#374151" }}>
            ${cost.cost_per_100_miles}
          </Text>
        </View>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Monthly Budget
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#374151" }}>
            ${cost.monthly_fuel_budget}
          </Text>
        </View>
        <View style={{ alignItems: "center", flex: 1 }}>
          <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 4 }}>
            Savings Potential
          </Text>
          <Text style={{ fontSize: 18, fontWeight: "600", color: "#10B981" }}>
            ${cost.potential_monthly_savings}
          </Text>
        </View>
      </View>

      <View
        style={{
          padding: 12,
          backgroundColor: "#F0FDF4",
          borderRadius: 6,
        }}
      >
        <Text style={{ fontSize: 12, color: "#15803D", fontWeight: "600" }}>
          💰 Best Price Station: {cost.best_price_station}
        </Text>
        <Text style={{ fontSize: 11, color: "#166534", marginTop: 4 }}>
          Save up to ${cost.potential_monthly_savings}/month by choosing the
          best prices
        </Text>
      </View>
    </View>
  );
}
