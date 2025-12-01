/**
 * Feed Tab
 * Story 5.5: Mobile Feed Tab
 *
 * Swipeable card-based feed for load recommendations:
 * - Stack of swipeable cards
 * - Pull to refresh
 * - Quick stats summary
 * - Expanded detail modal
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Modal,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { MotiView } from "moti";
import * as Haptics from "expo-haptics";
import {
  Sparkles,
  RefreshCw,
  X,
  MapPin,
  TrendingUp,
  TrendingDown,
  Clock,
  Fuel,
  DollarSign,
  ChevronDown,
  Check,
  AlertCircle,
  Inbox,
} from "lucide-react-native";

import { useAuth } from "@/utils/auth/useAuth";
import { SwipeableLoadCard } from "@/components/AI/SwipeableLoadCard";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function FeedTab() {
  const insets = useSafeAreaInsets();
  const { auth, isReady, signIn } = useAuth();

  const [feedItems, setFeedItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedItem, setExpandedItem] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [actionHistory, setActionHistory] = useState([]);

  const fetchFeed = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const response = await fetch("/api/ai/feed?limit=20&sort=relevance");
      const data = await response.json();

      if (data.success) {
        setFeedItems(data.data || []);
        setStats(data.stats);
        setCurrentIndex(0);
      }
    } catch (error) {
      console.error("Feed error:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isReady && auth) {
      fetchFeed();
    } else if (isReady && !auth) {
      setIsLoading(false);
    }
  }, [isReady, auth, fetchFeed]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchFeed(false);
  };

  const handleAccept = async (predictionId) => {
    try {
      const response = await fetch("/api/ai/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept", prediction_id: predictionId }),
      });

      if (response.ok) {
        setActionHistory((prev) => [
          ...prev,
          { id: predictionId, action: "accept", timestamp: Date.now() },
        ]);
        advanceToNextCard();
      }
    } catch (error) {
      console.error("Accept error:", error);
    }
  };

  const handleReject = async (predictionId) => {
    try {
      const response = await fetch("/api/ai/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", prediction_id: predictionId }),
      });

      if (response.ok) {
        setActionHistory((prev) => [
          ...prev,
          { id: predictionId, action: "reject", timestamp: Date.now() },
        ]);
        advanceToNextCard();
      }
    } catch (error) {
      console.error("Reject error:", error);
    }
  };

  const handleExpand = (item) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedItem(item);
  };

  const handleUndo = (predictionId) => {
    // Remove from action history
    setActionHistory((prev) => prev.filter((h) => h.id !== predictionId));
    // Go back to previous card
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const advanceToNextCard = () => {
    setCurrentIndex((prev) => prev + 1);
  };

  // Loading state
  if (!isReady || isLoading) {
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
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={{ marginTop: 16, fontSize: 16, color: "#64748B" }}>
          Loading AI Feed...
        </Text>
      </View>
    );
  }

  // Auth required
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
              backgroundColor: "#3B82F6",
              justifyContent: "center",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <Sparkles size={32} color="white" />
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              color: "#1F2937",
              marginBottom: 8,
            }}
          >
            AI Load Feed
          </Text>
          <Text
            style={{
              fontSize: 16,
              color: "#6B7280",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            Sign in to access personalized load recommendations powered by AI.
          </Text>
          <Pressable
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
          </Pressable>
        </View>
      </View>
    );
  }

  const remainingItems = feedItems.slice(currentIndex);
  const hasMoreItems = remainingItems.length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: insets.top }}>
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
            style={{ width: 32, height: 32 }}
            transition={100}
          />
          <View style={{ marginLeft: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ fontSize: 18, fontWeight: "600", color: "#1F2937" }}>
                Load Feed
              </Text>
              <View
                style={{
                  marginLeft: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#EEF2FF",
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 12,
                }}
              >
                <Sparkles size={12} color="#4F46E5" />
                <Text
                  style={{
                    marginLeft: 4,
                    fontSize: 12,
                    fontWeight: "500",
                    color: "#4F46E5",
                  }}
                >
                  AI
                </Text>
              </View>
            </View>
            {stats && (
              <Text style={{ fontSize: 12, color: "#6B7280" }}>
                {stats.take_count} recommended • {stats.consider_count} to consider
              </Text>
            )}
          </View>
        </View>

        <Pressable
          onPress={handleRefresh}
          disabled={isRefreshing}
          style={{
            padding: 8,
            borderRadius: 8,
            backgroundColor: isRefreshing ? "#F3F4F6" : "transparent",
          }}
        >
          <RefreshCw
            size={20}
            color={isRefreshing ? "#9CA3AF" : "#6B7280"}
            style={isRefreshing ? { opacity: 0.5 } : {}}
          />
        </Pressable>
      </View>

      {/* Stats Summary */}
      {stats && (
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 8,
          }}
        >
          <StatPill
            label="Take"
            count={stats.take_count}
            color="#10B981"
            bgColor="#D1FAE5"
          />
          <StatPill
            label="Consider"
            count={stats.consider_count}
            color="#F59E0B"
            bgColor="#FEF3C7"
          />
          <StatPill
            label="Pass"
            count={stats.pass_count}
            color="#6B7280"
            bgColor="#F3F4F6"
          />
        </View>
      )}

      {/* Card Stack */}
      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8 }}>
        {!hasMoreItems ? (
          <EmptyState onRefresh={handleRefresh} isRefreshing={isRefreshing} />
        ) : (
          <View style={{ flex: 1 }}>
            {/* Show top 3 cards in stack */}
            {remainingItems.slice(0, 3).map((item, index) => (
              <MotiView
                key={item.id}
                from={{ scale: 1 - index * 0.05, translateY: index * 8 }}
                animate={{ scale: 1 - index * 0.05, translateY: index * 8 }}
                style={{
                  position: "absolute",
                  width: "100%",
                  zIndex: 3 - index,
                }}
              >
                {index === 0 ? (
                  <SwipeableLoadCard
                    item={item}
                    onAccept={handleAccept}
                    onReject={handleReject}
                    onExpand={handleExpand}
                    onUndo={handleUndo}
                  />
                ) : (
                  <CardPreview item={item} />
                )}
              </MotiView>
            ))}

            {/* Progress indicator */}
            <View
              style={{
                position: "absolute",
                bottom: 20,
                left: 0,
                right: 0,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 12, color: "#94A3B8" }}>
                {currentIndex + 1} of {feedItems.length}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Expanded Detail Modal */}
      <Modal
        visible={!!expandedItem}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpandedItem(null)}
      >
        {expandedItem && (
          <ExpandedLoadDetail
            item={expandedItem}
            onClose={() => setExpandedItem(null)}
            onAccept={() => {
              handleAccept(expandedItem.id);
              setExpandedItem(null);
            }}
            onReject={() => {
              handleReject(expandedItem.id);
              setExpandedItem(null);
            }}
            insets={insets}
          />
        )}
      </Modal>
    </View>
  );
}

/**
 * Stat Pill
 */
function StatPill({ label, count, color, bgColor }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: bgColor,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "600", color }}>{count}</Text>
      <Text style={{ fontSize: 12, color, marginLeft: 4 }}>{label}</Text>
    </View>
  );
}

/**
 * Card Preview (for stack effect)
 */
function CardPreview({ item }) {
  const { route } = item;

  return (
    <View
      style={{
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <MapPin size={14} color="#22c55e" />
        <Text
          style={{ flex: 1, fontSize: 14, color: "#334155", marginLeft: 4 }}
          numberOfLines={1}
        >
          {route.origin}
        </Text>
        <Text style={{ color: "#cbd5e1", marginHorizontal: 8 }}>→</Text>
        <MapPin size={14} color="#ef4444" />
        <Text
          style={{ flex: 1, fontSize: 14, color: "#334155", marginLeft: 4 }}
          numberOfLines={1}
        >
          {route.destination}
        </Text>
      </View>
    </View>
  );
}

/**
 * Empty State
 */
function EmptyState({ onRefresh, isRefreshing }) {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 32,
      }}
    >
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: "#F1F5F9",
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <Inbox size={40} color="#94A3B8" />
      </View>
      <Text
        style={{
          fontSize: 18,
          fontWeight: "600",
          color: "#334155",
          marginBottom: 8,
        }}
      >
        All Caught Up!
      </Text>
      <Text
        style={{
          fontSize: 14,
          color: "#64748B",
          textAlign: "center",
          marginBottom: 24,
        }}
      >
        You&apos;ve reviewed all available loads. Check back later for new
        recommendations.
      </Text>
      <Pressable
        onPress={onRefresh}
        disabled={isRefreshing}
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#2563EB",
          paddingHorizontal: 20,
          paddingVertical: 12,
          borderRadius: 8,
        }}
      >
        <RefreshCw size={16} color="white" />
        <Text
          style={{
            color: "white",
            fontSize: 14,
            fontWeight: "600",
            marginLeft: 8,
          }}
        >
          {isRefreshing ? "Refreshing..." : "Refresh Feed"}
        </Text>
      </Pressable>
    </View>
  );
}

/**
 * Expanded Load Detail Modal Content
 */
function ExpandedLoadDetail({ item, onClose, onAccept, onReject, insets }) {
  const { route, load, prediction, meta } = item;
  const isProfit = prediction.profit >= 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingTop: insets.top + 8,
          paddingBottom: 12,
          backgroundColor: "white",
          borderBottomWidth: 1,
          borderBottomColor: "#E5E7EB",
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "600", color: "#1F2937" }}>
          Load Details
        </Text>
        <Pressable onPress={onClose} style={{ padding: 8 }}>
          <X size={24} color="#6B7280" />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }}
      >
        {/* Route Card */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: "#64748B",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            Route
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <MapPin size={16} color="#22c55e" />
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#334155",
                    marginLeft: 8,
                  }}
                >
                  {route.origin}
                </Text>
              </View>
              <View
                style={{
                  width: 1,
                  height: 20,
                  backgroundColor: "#E2E8F0",
                  marginLeft: 8,
                  marginVertical: 4,
                }}
              />
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <MapPin size={16} color="#ef4444" />
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: "#334155",
                    marginLeft: 8,
                  }}
                >
                  {route.destination}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ fontSize: 24, fontWeight: "bold", color: "#1F2937" }}>
                {route.miles?.toLocaleString()}
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B" }}>miles</Text>
            </View>
          </View>
        </View>

        {/* Financial Card */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: "#64748B",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            Financial Analysis
          </Text>

          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>Rate Offered</Text>
              <Text style={{ fontSize: 20, fontWeight: "600", color: "#334155" }}>
                ${load.rate_offered?.toLocaleString()}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>Est. Profit</Text>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {isProfit ? (
                  <TrendingUp size={18} color="#16a34a" />
                ) : (
                  <TrendingDown size={18} color="#dc2626" />
                )}
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: "bold",
                    color: isProfit ? "#16a34a" : "#dc2626",
                    marginLeft: 4,
                  }}
                >
                  {isProfit ? "+" : "-"}${Math.abs(prediction.profit).toFixed(0)}
                </Text>
              </View>
            </View>
          </View>

          <View
            style={{
              flexDirection: "row",
              marginTop: 16,
              paddingTop: 16,
              borderTopWidth: 1,
              borderTopColor: "#F1F5F9",
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>$/Mile</Text>
              <Text style={{ fontSize: 14, fontWeight: "500", color: "#334155" }}>
                ${(load.rate_offered / (route.miles || 1)).toFixed(2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>Est. Fuel</Text>
              <Text style={{ fontSize: 14, fontWeight: "500", color: "#334155" }}>
                ${prediction.estimated_fuel?.toFixed(0) || "--"}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: "#64748B" }}>Confidence</Text>
              <Text style={{ fontSize: 14, fontWeight: "500", color: "#334155" }}>
                {(prediction.confidence * 100).toFixed(0)}%
              </Text>
            </View>
          </View>
        </View>

        {/* AI Recommendation */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: "#64748B",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            AI Recommendation
          </Text>
          <RecommendationDisplay recommendation={prediction.recommendation} />

          {prediction.factors && prediction.factors.length > 0 && (
            <View style={{ marginTop: 12 }}>
              {prediction.factors.slice(0, 3).map((factor, index) => (
                <View
                  key={index}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 8,
                  }}
                >
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor:
                        factor.impact === "positive" ? "#22c55e" : "#f59e0b",
                      marginRight: 8,
                    }}
                  />
                  <Text style={{ fontSize: 13, color: "#475569", flex: 1 }}>
                    {factor.description}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Load Details */}
        <View
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: "#64748B",
              marginBottom: 12,
              textTransform: "uppercase",
              letterSpacing: 0.5,
            }}
          >
            Load Information
          </Text>

          <DetailRow label="Pickup" value={load.pickup_time || "Flexible"} />
          <DetailRow label="Delivery" value={load.delivery_time || "Standard"} />
          <DetailRow label="Weight" value={`${load.weight?.toLocaleString() || "--"} lbs`} />
          <DetailRow label="Equipment" value={load.equipment_type || "Dry Van"} />
          {meta?.is_preferred_corridor && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 8,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: "#F1F5F9",
              }}
            >
              <Text style={{ fontSize: 13, color: "#D97706" }}>
                ⭐ Familiar Route
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          flexDirection: "row",
          padding: 16,
          paddingBottom: insets.bottom + 16,
          backgroundColor: "white",
          borderTopWidth: 1,
          borderTopColor: "#E5E7EB",
          gap: 12,
        }}
      >
        <Pressable
          onPress={onReject}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14,
            backgroundColor: "#FEE2E2",
            borderRadius: 12,
          }}
        >
          <X size={20} color="#DC2626" />
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: "#DC2626",
              marginLeft: 8,
            }}
          >
            Pass
          </Text>
        </Pressable>

        <Pressable
          onPress={onAccept}
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14,
            backgroundColor: "#22C55E",
            borderRadius: 12,
          }}
        >
          <Check size={20} color="white" />
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: "white",
              marginLeft: 8,
            }}
          >
            Accept
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Recommendation Display
 */
function RecommendationDisplay({ recommendation }) {
  const styles = {
    TAKE: { bg: "#DCFCE7", color: "#16A34A", label: "Take This Load" },
    CONSIDER: { bg: "#FEF3C7", color: "#D97706", label: "Consider Carefully" },
    PASS: { bg: "#FEE2E2", color: "#DC2626", label: "Recommend Passing" },
  };

  const style = styles[recommendation] || styles.CONSIDER;

  return (
    <View
      style={{
        backgroundColor: style.bg,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "600", color: style.color }}>
        {style.label}
      </Text>
    </View>
  );
}

/**
 * Detail Row
 */
function DetailRow({ label, value }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9",
      }}
    >
      <Text style={{ fontSize: 14, color: "#64748B" }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: "500", color: "#334155" }}>
        {value}
      </Text>
    </View>
  );
}
