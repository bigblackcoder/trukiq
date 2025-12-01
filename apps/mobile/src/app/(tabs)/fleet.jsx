import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Truck, ExternalLink } from "lucide-react-native";

export default function FleetManagement() {
  const insets = useSafeAreaInsets();

  const openWebFleet = () => {
    // This would open the web version in a WebView or external browser
    console.log("Opening web fleet management...");
  };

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
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: "white",
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <Truck size={24} color="#2563EB" />
        <Text
          style={{
            fontSize: 20,
            fontWeight: "600",
            color: "#374151",
            marginLeft: 8,
          }}
        >
          Fleet Management
        </Text>
      </View>

      {/* Content */}
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 32,
        }}
      >
        <Truck size={64} color="#64748B" />
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: "#374151",
            marginTop: 16,
            textAlign: "center",
          }}
        >
          Fleet Management
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: "#64748B",
            marginTop: 8,
            textAlign: "center",
            lineHeight: 20,
          }}
        >
          For comprehensive fleet management with truck configuration,{"\n"}
          use the full web version.
        </Text>

        <TouchableOpacity
          onPress={openWebFleet}
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#2563EB",
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 8,
            marginTop: 24,
          }}
        >
          <ExternalLink size={16} color="white" />
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: "white",
              marginLeft: 8,
            }}
          >
            Open Web Fleet
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
