/**
 * Swipeable Load Card Component
 * Story 5.4: Swipeable Feed (Mobile)
 *
 * Swipeable card for mobile feed:
 * - Swipe RIGHT → Accept
 * - Swipe LEFT → Pass
 * - Swipe UP → Expand details
 * - Haptic feedback
 * - Undo option for 3 seconds
 */

import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  PanResponder,
  Dimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import { MotiView } from "moti";
import {
  MapPin,
  TrendingUp,
  TrendingDown,
  ChevronUp,
  Check,
  X,
  Star,
} from "lucide-react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const SWIPE_OUT_DURATION = 250;

export function SwipeableLoadCard({
  item,
  onAccept,
  onReject,
  onExpand,
  onUndo,
  style,
}) {
  const position = useRef(new Animated.ValueXY()).current;
  const [swiped, setSwiped] = useState(null); // 'accepted' | 'rejected' | null
  const [showUndo, setShowUndo] = useState(false);
  const undoTimeoutRef = useRef(null);

  const { route, load, prediction, meta } = item;
  const isProfit = prediction.profit >= 0;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (_, gesture) => {
        // Swipe right - Accept
        if (gesture.dx > SWIPE_THRESHOLD) {
          handleSwipeRight();
        }
        // Swipe left - Reject
        else if (gesture.dx < -SWIPE_THRESHOLD) {
          handleSwipeLeft();
        }
        // Swipe up - Expand
        else if (gesture.dy < -SWIPE_THRESHOLD) {
          handleSwipeUp();
        }
        // Return to center
        else {
          resetPosition();
        }
      },
    })
  ).current;

  const handleSwipeRight = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.timing(position, {
      toValue: { x: SCREEN_WIDTH + 100, y: 0 },
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => {
      setSwiped("accepted");
      setShowUndo(true);
      startUndoTimer(() => {
        onAccept(item.id);
        setShowUndo(false);
      });
    });
  };

  const handleSwipeLeft = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(position, {
      toValue: { x: -SCREEN_WIDTH - 100, y: 0 },
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => {
      setSwiped("rejected");
      setShowUndo(true);
      startUndoTimer(() => {
        onReject(item.id);
        setShowUndo(false);
      });
    });
  };

  const handleSwipeUp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    resetPosition();
    onExpand(item);
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
    }).start();
  };

  const startUndoTimer = (callback) => {
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current);
    }
    undoTimeoutRef.current = setTimeout(callback, 3000);
  };

  const handleUndo = () => {
    if (undoTimeoutRef.current) {
      clearTimeout(undoTimeoutRef.current);
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSwiped(null);
    setShowUndo(false);
    position.setValue({ x: 0, y: 0 });
    onUndo?.(item.id);
  };

  // Interpolate card rotation based on position
  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
    outputRange: ["-10deg", "0deg", "10deg"],
  });

  // Interpolate overlay opacity
  const acceptOpacity = position.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const rejectOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  // If swiped, show undo option
  if (swiped && showUndo) {
    return (
      <MotiView
        from={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        style={[styles.undoContainer, style]}
      >
        <View style={styles.undoContent}>
          <Text style={styles.undoText}>
            {swiped === "accepted" ? "Load Accepted" : "Load Passed"}
          </Text>
          <Pressable onPress={handleUndo} style={styles.undoButton}>
            <Text style={styles.undoButtonText}>Undo</Text>
          </Pressable>
        </View>
      </MotiView>
    );
  }

  // If already actioned, hide
  if (swiped) {
    return null;
  }

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.card,
        style,
        {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { rotate },
          ],
        },
      ]}
    >
      {/* Accept Overlay */}
      <Animated.View
        style={[styles.overlay, styles.acceptOverlay, { opacity: acceptOpacity }]}
      >
        <Check color="#fff" size={48} />
        <Text style={styles.overlayText}>Accept</Text>
      </Animated.View>

      {/* Reject Overlay */}
      <Animated.View
        style={[styles.overlay, styles.rejectOverlay, { opacity: rejectOpacity }]}
      >
        <X color="#fff" size={48} />
        <Text style={styles.overlayText}>Pass</Text>
      </Animated.View>

      {/* Card Content */}
      <View style={styles.content}>
        {/* Route */}
        <View style={styles.routeRow}>
          <View style={styles.location}>
            <MapPin size={14} color="#22c55e" />
            <Text style={styles.locationText} numberOfLines={1}>
              {route.origin}
            </Text>
          </View>
          <Text style={styles.arrow}>→</Text>
          <View style={styles.location}>
            <MapPin size={14} color="#ef4444" />
            <Text style={styles.locationText} numberOfLines={1}>
              {route.destination}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Distance</Text>
            <Text style={styles.statValue}>{route.miles?.toLocaleString()} mi</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Rate</Text>
            <Text style={styles.statValue}>${load.rate_offered?.toLocaleString()}</Text>
          </View>
          <View style={[styles.stat, styles.profitStat]}>
            <Text style={styles.statLabel}>Est. Profit</Text>
            <View style={styles.profitRow}>
              {isProfit ? (
                <TrendingUp size={16} color="#16a34a" />
              ) : (
                <TrendingDown size={16} color="#dc2626" />
              )}
              <Text
                style={[
                  styles.profitValue,
                  { color: isProfit ? "#16a34a" : "#dc2626" },
                ]}
              >
                {isProfit ? "+" : "-"}${Math.abs(prediction.profit).toFixed(0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Recommendation Badge */}
        <View style={styles.badgeRow}>
          <RecommendationBadge recommendation={prediction.recommendation} />
          <ConfidenceBar confidence={prediction.confidence} />
        </View>

        {/* Familiar Route Badge */}
        {meta?.is_preferred_corridor && (
          <View style={styles.familiarBadge}>
            <Star size={12} color="#d97706" fill="#fbbf24" />
            <Text style={styles.familiarText}>Familiar route</Text>
          </View>
        )}

        {/* Swipe Hint */}
        <View style={styles.swipeHint}>
          <ChevronUp size={16} color="#94a3b8" />
          <Text style={styles.swipeHintText}>Swipe up for details</Text>
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Recommendation Badge
 */
function RecommendationBadge({ recommendation }) {
  const styles = {
    TAKE: { bg: "#dcfce7", text: "#16a34a", label: "Take It" },
    CONSIDER: { bg: "#fef3c7", text: "#d97706", label: "Consider" },
    PASS: { bg: "#fee2e2", text: "#dc2626", label: "Pass" },
  };

  const style = styles[recommendation] || styles.CONSIDER;

  return (
    <View style={[badgeStyles.badge, { backgroundColor: style.bg }]}>
      <Text style={[badgeStyles.badgeText, { color: style.text }]}>
        {style.label}
      </Text>
    </View>
  );
}

/**
 * Confidence Bar
 */
function ConfidenceBar({ confidence }) {
  const percentage = (confidence * 100).toFixed(0);
  const color =
    confidence >= 0.8 ? "#22c55e" : confidence >= 0.6 ? "#3b82f6" : "#f59e0b";

  return (
    <View style={badgeStyles.confidenceContainer}>
      <Text style={badgeStyles.confidenceLabel}>{percentage}% confident</Text>
      <View style={badgeStyles.confidenceBar}>
        <View
          style={[
            badgeStyles.confidenceFill,
            { width: `${percentage}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: "hidden",
  },
  content: {
    padding: 16,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  acceptOverlay: {
    backgroundColor: "rgba(34, 197, 94, 0.9)",
  },
  rejectOverlay: {
    backgroundColor: "rgba(239, 68, 68, 0.9)",
  },
  overlayText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 8,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  locationText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginLeft: 4,
  },
  arrow: {
    color: "#cbd5e1",
    marginHorizontal: 8,
    fontSize: 16,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  stat: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#475569",
  },
  profitStat: {
    alignItems: "flex-end",
  },
  profitRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  profitValue: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 4,
  },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  familiarBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  familiarText: {
    fontSize: 12,
    color: "#d97706",
    marginLeft: 4,
  },
  swipeHint: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  swipeHintText: {
    fontSize: 12,
    color: "#94a3b8",
    marginLeft: 4,
  },
  undoContainer: {
    backgroundColor: "#334155",
    borderRadius: 16,
    padding: 16,
  },
  undoContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  undoText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  undoButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  undoButtonText: {
    color: "#334155",
    fontWeight: "600",
  },
});

const badgeStyles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  confidenceContainer: {
    flex: 1,
    marginLeft: 12,
  },
  confidenceLabel: {
    fontSize: 11,
    color: "#64748b",
    marginBottom: 4,
    textAlign: "right",
  },
  confidenceBar: {
    height: 4,
    backgroundColor: "#e2e8f0",
    borderRadius: 2,
    overflow: "hidden",
  },
  confidenceFill: {
    height: "100%",
    borderRadius: 2,
  },
});

export default SwipeableLoadCard;
