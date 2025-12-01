import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Alert, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MapView, { PROVIDER_GOOGLE, Marker } from "react-native-maps";
import { MapPin, Truck, Navigation, Layers, Fuel } from "lucide-react-native";

export default function TruckMapTab() {
  const insets = useSafeAreaInsets();
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [trucks, setTrucks] = useState([]);
  const [telemetryData, setTelemetryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mapType, setMapType] = useState("standard");

  useEffect(() => {
    fetchTrucks();
  }, []);

  useEffect(() => {
    if (selectedTruck) {
      fetchTelemetryData(selectedTruck.id);
      const interval = setInterval(() => {
        fetchTelemetryData(selectedTruck.id);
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

  // Default to Los Angeles if no telemetry data
  const position = telemetryData
    ? {
        latitude: telemetryData.location_lat,
        longitude: telemetryData.location_lng,
      }
    : { latitude: 34.0522, longitude: -118.2437 };

  const toggleMapType = () => {
    setMapType((prev) => (prev === "standard" ? "satellite" : "standard"));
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
        <MapPin size={32} color="#2563EB" />
        <Text style={{ marginTop: 16, fontSize: 16, color: "#64748B" }}>
          Loading Map...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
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
          zIndex: 1,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Image
            source="https://ucarecdn.com/2a5060b5-8e8f-4c51-8fa3-723daa3f457d/-/format/auto/"
            style={{ width: 28, height: 28, marginRight: 8 }}
            transition={100}
          />
          <Text
            style={{
              fontSize: 18,
              fontWeight: "600",
              color: "#374151",
            }}
          >
            Truck Location
          </Text>
        </View>

        <TouchableOpacity
          onPress={toggleMapType}
          style={{
            backgroundColor: "#F3F4F6",
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 20,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <Layers size={16} color="#374151" />
          <Text
            style={{
              fontSize: 12,
              fontWeight: "500",
              color: "#374151",
              marginLeft: 4,
            }}
          >
            {mapType === "standard" ? "Map" : "Satellite"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Map */}
      <View style={{ flex: 1 }}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFillObject}
          region={{
            ...position,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          mapType={mapType}
          showsUserLocation={true}
          showsMyLocationButton={true}
          showsCompass={true}
          showsScale={true}
        >
          <Marker
            coordinate={position}
            title={selectedTruck?.nickname || "Truck"}
            description={`${selectedTruck?.make} ${selectedTruck?.model}`}
          >
            <View
              style={{
                backgroundColor: "#2563EB",
                padding: 8,
                borderRadius: 20,
                borderWidth: 3,
                borderColor: "#ffffff",
              }}
            >
              <Truck size={20} color="#ffffff" />
            </View>
          </Marker>
        </MapView>
      </View>

      {/* Bottom Info Panel */}
      <View
        style={{
          position: "absolute",
          bottom: insets.bottom + 20,
          left: 16,
          right: 16,
          backgroundColor: "white",
          borderRadius: 12,
          padding: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 5,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              backgroundColor: "#2563EB",
              borderRadius: 16,
              justifyContent: "center",
              alignItems: "center",
              marginRight: 12,
            }}
          >
            <Truck size={16} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
              {selectedTruck?.nickname || "No truck selected"}
            </Text>
            <Text style={{ fontSize: 14, color: "#64748B" }}>
              {selectedTruck?.make} {selectedTruck?.model}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 2 }}>
              Speed
            </Text>
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
              {telemetryData ? `${Math.round(telemetryData.speed)} mph` : "--"}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 2 }}>
              Fuel Level
            </Text>
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
              {telemetryData
                ? `${Math.round(telemetryData.fuel_level)}%`
                : "--"}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 2 }}>
              Grade
            </Text>
            <Text style={{ fontSize: 16, fontWeight: "600", color: "#374151" }}>
              {telemetryData
                ? `${telemetryData.grade_percentage?.toFixed(1)}%`
                : "--"}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: "#F3F4F6",
              paddingVertical: 8,
              borderRadius: 8,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginRight: 8,
            }}
          >
            <Navigation size={16} color="#374151" />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: "#374151",
                marginLeft: 4,
              }}
            >
              Navigate
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: "#F3F4F6",
              paddingVertical: 8,
              borderRadius: 8,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginLeft: 8,
            }}
          >
            <Fuel size={16} color="#374151" />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "500",
                color: "#374151",
                marginLeft: 4,
              }}
            >
              Fuel Stations
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
