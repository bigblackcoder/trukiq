/**
 * Notification Service
 * Story 5.6: Push Notification Setup
 *
 * Handles push notification registration and permissions:
 * - Request permissions
 * - Get Expo push token
 * - Register token with backend
 * - Configure notification handlers
 */

import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Request notification permissions
 * @returns {Promise<boolean>} Whether permissions were granted
 */
export async function requestNotificationPermissions() {
  if (!Device.isDevice) {
    console.log("Push notifications require a physical device");
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Failed to get push notification permissions");
    return false;
  }

  return true;
}

/**
 * Get the Expo push token
 * @returns {Promise<string|null>} The push token or null if unavailable
 */
export async function getExpoPushToken() {
  if (!Device.isDevice) {
    console.log("Push notifications require a physical device");
    return null;
  }

  try {
    // Get project ID from app config
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      console.log("No Expo project ID found");
      // Fallback for development
      const token = await Notifications.getExpoPushTokenAsync();
      return token.data;
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    return token.data;
  } catch (error) {
    console.error("Error getting push token:", error);
    return null;
  }
}

/**
 * Register push token with backend
 * @param {string} token - The Expo push token
 * @returns {Promise<boolean>} Whether registration was successful
 */
export async function registerPushToken(token) {
  if (!token) return false;

  try {
    const response = await fetch("/api/ai/notifications/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        push_token: token,
        platform: Platform.OS,
        device_name: Device.deviceName || "Unknown",
      }),
    });

    const data = await response.json();
    return data.success || false;
  } catch (error) {
    console.error("Error registering push token:", error);
    return false;
  }
}

/**
 * Initialize push notifications
 * Requests permissions, gets token, and registers with backend
 * @returns {Promise<{success: boolean, token: string|null}>}
 */
export async function initializePushNotifications() {
  // Request permissions
  const hasPermission = await requestNotificationPermissions();

  if (!hasPermission) {
    return { success: false, token: null, reason: "permissions_denied" };
  }

  // Get push token
  const token = await getExpoPushToken();

  if (!token) {
    return { success: false, token: null, reason: "token_unavailable" };
  }

  // Register with backend
  const registered = await registerPushToken(token);

  // Setup Android channel
  if (Platform.OS === "android") {
    await setupAndroidChannel();
  }

  return {
    success: registered,
    token,
    reason: registered ? null : "registration_failed",
  };
}

/**
 * Setup Android notification channel
 */
async function setupAndroidChannel() {
  await Notifications.setNotificationChannelAsync("load-recommendations", {
    name: "Load Recommendations",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#2563EB",
    sound: "default",
  });

  await Notifications.setNotificationChannelAsync("trip-reminders", {
    name: "Trip Reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: "default",
  });

  await Notifications.setNotificationChannelAsync("network-updates", {
    name: "Network Updates",
    importance: Notifications.AndroidImportance.LOW,
  });
}

/**
 * Add notification received listener
 * @param {Function} callback - Called when notification is received while app is foregrounded
 * @returns {Object} Subscription object with remove() method
 */
export function addNotificationReceivedListener(callback) {
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Add notification response listener
 * @param {Function} callback - Called when user interacts with notification
 * @returns {Object} Subscription object with remove() method
 */
export function addNotificationResponseReceivedListener(callback) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

/**
 * Get last notification response (for app opened via notification)
 * @returns {Promise<Object|null>} The notification response or null
 */
export async function getLastNotificationResponse() {
  return await Notifications.getLastNotificationResponseAsync();
}

/**
 * Set badge count
 * @param {number} count - Badge count to display
 */
export async function setBadgeCount(count) {
  await Notifications.setBadgeCountAsync(count);
}

/**
 * Get current badge count
 * @returns {Promise<number>} Current badge count
 */
export async function getBadgeCount() {
  return await Notifications.getBadgeCountAsync();
}

/**
 * Schedule a local notification
 * @param {Object} options - Notification options
 * @returns {Promise<string>} Notification identifier
 */
export async function scheduleLocalNotification({
  title,
  body,
  data = {},
  seconds = 1,
  channelId = "load-recommendations",
}) {
  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
      ...(Platform.OS === "android" && { channelId }),
    },
    trigger: { seconds },
  });
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Dismiss all delivered notifications
 */
export async function dismissAllNotifications() {
  await Notifications.dismissAllNotificationsAsync();
}

export default {
  requestNotificationPermissions,
  getExpoPushToken,
  registerPushToken,
  initializePushNotifications,
  addNotificationReceivedListener,
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  setBadgeCount,
  getBadgeCount,
  scheduleLocalNotification,
  cancelAllNotifications,
  dismissAllNotifications,
};
