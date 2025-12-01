/**
 * useNotifications Hook
 * Story 5.6: Push Notification Setup
 *
 * React hook for managing push notifications:
 * - Initialize on mount
 * - Handle notification events
 * - Navigate on notification tap
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import {
  initializePushNotifications,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  setBadgeCount,
} from "./NotificationService";

/**
 * Hook for managing push notifications
 * @param {Object} options - Configuration options
 * @param {boolean} options.autoInit - Whether to initialize automatically
 * @returns {Object} Notification state and methods
 */
export function useNotifications({ autoInit = true } = {}) {
  const router = useRouter();
  const [isInitialized, setIsInitialized] = useState(false);
  const [pushToken, setPushToken] = useState(null);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [lastNotification, setLastNotification] = useState(null);

  const notificationReceivedRef = useRef();
  const notificationResponseRef = useRef();

  /**
   * Initialize push notifications
   */
  const initialize = useCallback(async () => {
    try {
      const result = await initializePushNotifications();

      setPushToken(result.token);
      setPermissionStatus(result.success ? "granted" : result.reason);
      setIsInitialized(true);

      return result;
    } catch (error) {
      console.error("Notification init error:", error);
      setPermissionStatus("error");
      setIsInitialized(true);
      return { success: false, token: null, reason: "error" };
    }
  }, []);

  /**
   * Handle notification received while app is foregrounded
   */
  const handleNotificationReceived = useCallback((notification) => {
    console.log("Notification received:", notification);
    setLastNotification(notification);

    // Light haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Update badge count
    const data = notification.request.content.data;
    if (data?.badge_count !== undefined) {
      setBadgeCount(data.badge_count);
    }
  }, []);

  /**
   * Handle notification interaction (tap)
   */
  const handleNotificationResponse = useCallback(
    (response) => {
      console.log("Notification response:", response);

      const data = response.notification.request.content.data;

      // Navigate based on notification type
      if (data?.type === "load_recommendation" && data?.prediction_id) {
        router.push(`/load-analysis?id=${data.prediction_id}`);
      } else if (data?.type === "trip_reminder" && data?.trip_id) {
        router.push(`/trips/${data.trip_id}`);
      } else if (data?.type === "feed_update") {
        router.push("/(tabs)/feed");
      } else if (data?.route) {
        router.push(data.route);
      }

      // Clear badge on interaction
      setBadgeCount(0);
    },
    [router]
  );

  /**
   * Check for notification that launched the app
   */
  const checkInitialNotification = useCallback(async () => {
    const response = await getLastNotificationResponse();

    if (response) {
      handleNotificationResponse(response);
    }
  }, [handleNotificationResponse]);

  /**
   * Setup listeners
   */
  useEffect(() => {
    // Add listeners
    notificationReceivedRef.current = addNotificationReceivedListener(
      handleNotificationReceived
    );
    notificationResponseRef.current = addNotificationResponseReceivedListener(
      handleNotificationResponse
    );

    // Check for initial notification
    checkInitialNotification();

    // Cleanup
    return () => {
      if (notificationReceivedRef.current) {
        notificationReceivedRef.current.remove();
      }
      if (notificationResponseRef.current) {
        notificationResponseRef.current.remove();
      }
    };
  }, [handleNotificationReceived, handleNotificationResponse, checkInitialNotification]);

  /**
   * Auto-initialize if enabled
   */
  useEffect(() => {
    if (autoInit && !isInitialized) {
      initialize();
    }
  }, [autoInit, isInitialized, initialize]);

  return {
    isInitialized,
    pushToken,
    permissionStatus,
    lastNotification,
    initialize,
  };
}

export default useNotifications;
