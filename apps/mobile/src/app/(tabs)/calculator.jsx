import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Calculator, ExternalLink } from "lucide-react-native";

export default function WeightCalculator() {
  const insets = useSafeAreaInsets();

  const openWebCalculator = () => {
    // This would open the web version in a WebView or external browser
    console.log("Opening web weight calculator...");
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
        <Calculator size={24} color="#2563EB" />
        <Text
          style={{
            fontSize: 20,
            fontWeight: "600",
            color: "#374151",
            marginLeft: 8,
          }}
        >
          Weight Calculator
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
        <Calculator size={64} color="#64748B" />
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: "#374151",
            marginTop: 16,
            textAlign: "center",
          }}
        >
          Weight Calculator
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
          For the best weight calculator experience with visual load
          positioning,{"\n"}
          use the full web version.
        </Text>

        <TouchableOpacity
          onPress={openWebCalculator}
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
            Open Web Calculator
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
