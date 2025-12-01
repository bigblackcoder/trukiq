/**
 * Push Notification Service (Server-Side)
 * Story 5.7: Send Push Notification Service
 *
 * Sends push notifications via Expo Push API:
 * - Single and batch notifications
 * - Load recommendation alerts
 * - Trip completion reminders
 * - Network updates
 */

import sql from "@/app/api/utils/sql";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

/**
 * Send push notification(s) via Expo
 * @param {Array} messages - Array of push messages
 * @returns {Promise<Object>} Response from Expo
 */
async function sendPushNotifications(messages) {
  if (!messages || messages.length === 0) {
    return { success: true, data: { sent: 0 } };
  }

  try {
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });

    const result = await response.json();

    // Handle receipts for error tracking
    if (result.data) {
      await handlePushReceipts(result.data, messages);
    }

    return {
      success: true,
      data: {
        sent: messages.length,
        tickets: result.data,
      },
    };
  } catch (error) {
    console.error("Push notification error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Handle push receipts and deactivate invalid tokens
 */
async function handlePushReceipts(tickets, messages) {
  for (let i = 0; i < tickets.length; i++) {
    const ticket = tickets[i];
    const message = messages[i];

    if (ticket.status === "error") {
      console.error(`Push error for token ${message.to}:`, ticket.message);

      // Deactivate invalid tokens
      if (
        ticket.details?.error === "DeviceNotRegistered" ||
        ticket.details?.error === "InvalidCredentials"
      ) {
        await deactivatePushToken(message.to);
      }
    }
  }
}

/**
 * Deactivate a push token
 */
async function deactivatePushToken(token) {
  try {
    await sql`
      UPDATE user_push_tokens
      SET is_active = false, updated_at = NOW()
      WHERE push_token = ${token}
    `;
  } catch (error) {
    console.error("Error deactivating token:", error);
  }
}

/**
 * Get active push tokens for a user
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of push tokens
 */
export async function getUserPushTokens(userId) {
  const tokens = await sql`
    SELECT push_token, platform
    FROM user_push_tokens
    WHERE user_id = ${userId}
      AND is_active = true
    ORDER BY updated_at DESC
    LIMIT 5
  `;

  return tokens.map((t) => t.push_token);
}

/**
 * Send notification to a specific user
 * @param {string} userId - User ID
 * @param {Object} notification - Notification content
 * @returns {Promise<Object>} Result
 */
export async function sendToUser(userId, notification) {
  const tokens = await getUserPushTokens(userId);

  if (tokens.length === 0) {
    return { success: true, data: { sent: 0, reason: "no_tokens" } };
  }

  // Check user preferences
  const preferences = await getUserNotificationPreferences(userId);

  if (!preferences.push_enabled) {
    return { success: true, data: { sent: 0, reason: "disabled" } };
  }

  // Check category-specific preferences
  const category = notification.data?.type || "general";
  if (!isCategoryEnabled(preferences, category)) {
    return { success: true, data: { sent: 0, reason: "category_disabled" } };
  }

  const messages = tokens.map((token) => ({
    to: token,
    title: notification.title,
    body: notification.body,
    data: notification.data || {},
    sound: notification.sound !== false ? "default" : null,
    badge: notification.badge,
    priority: notification.priority || "default",
    channelId: notification.channelId || "load-recommendations",
  }));

  return sendPushNotifications(messages);
}

/**
 * Send load recommendation notification
 * @param {string} userId - User ID
 * @param {Object} load - Load data
 * @param {Object} prediction - Prediction data
 */
export async function sendLoadRecommendation(userId, load, prediction) {
  const title = prediction.recommendation === "TAKE"
    ? "New Recommended Load!"
    : "New Load to Consider";

  const profit = prediction.profit >= 0
    ? `+$${prediction.profit.toFixed(0)}`
    : `-$${Math.abs(prediction.profit).toFixed(0)}`;

  const body = `${load.origin} → ${load.destination}\n$${load.rate_offered?.toLocaleString()} • Est. ${profit}`;

  return sendToUser(userId, {
    title,
    body,
    data: {
      type: "load_recommendation",
      prediction_id: prediction.id,
      recommendation: prediction.recommendation,
    },
    channelId: "load-recommendations",
    priority: prediction.recommendation === "TAKE" ? "high" : "default",
  });
}

/**
 * Send trip completion reminder
 * @param {string} userId - User ID
 * @param {Object} trip - Trip data
 */
export async function sendTripCompletionReminder(userId, trip) {
  const body = `${trip.origin} → ${trip.destination}\nComplete this trip to improve your AI predictions`;

  return sendToUser(userId, {
    title: "Trip Completion Needed",
    body,
    data: {
      type: "trip_reminder",
      trip_id: trip.id,
    },
    channelId: "trip-reminders",
  });
}

/**
 * Send batch trip completion reminders
 * @param {string} userId - User ID
 * @param {number} count - Number of pending trips
 */
export async function sendBatchTripReminder(userId, count) {
  return sendToUser(userId, {
    title: "Trips Awaiting Completion",
    body: `You have ${count} trips waiting for actual results. Complete them to improve your AI.`,
    data: {
      type: "trip_reminder",
      route: "/trips",
    },
    channelId: "trip-reminders",
  });
}

/**
 * Send network update notification
 * @param {string} userId - User ID
 * @param {Object} update - Update data
 */
export async function sendNetworkUpdate(userId, update) {
  return sendToUser(userId, {
    title: "Network Intelligence Updated",
    body: update.message,
    data: {
      type: "network_update",
      corridor: update.corridor,
    },
    channelId: "network-updates",
    priority: "low",
  });
}

/**
 * Send feed update notification (new loads available)
 * @param {string} userId - User ID
 * @param {number} newCount - Number of new recommendations
 */
export async function sendFeedUpdate(userId, newCount) {
  if (newCount < 3) return { success: true, data: { sent: 0, reason: "below_threshold" } };

  return sendToUser(userId, {
    title: `${newCount} New Load Recommendations`,
    body: "New loads matching your preferences are available in your feed",
    data: {
      type: "feed_update",
      count: newCount,
    },
    channelId: "load-recommendations",
    badge: newCount,
  });
}

/**
 * Get user notification preferences
 */
async function getUserNotificationPreferences(userId) {
  const result = await sql`
    SELECT notification_preferences
    FROM ai_user_settings
    WHERE user_id = ${userId}
  `;

  if (result.length === 0) {
    return getDefaultPreferences();
  }

  const prefs = typeof result[0].notification_preferences === "string"
    ? JSON.parse(result[0].notification_preferences)
    : result[0].notification_preferences;

  return { ...getDefaultPreferences(), ...prefs };
}

/**
 * Get default notification preferences
 */
function getDefaultPreferences() {
  return {
    push_enabled: true,
    load_recommendations: true,
    trip_reminders: true,
    network_updates: false,
    quiet_hours_enabled: false,
    quiet_hours_start: "22:00",
    quiet_hours_end: "07:00",
  };
}

/**
 * Check if category is enabled
 */
function isCategoryEnabled(preferences, category) {
  const categoryMap = {
    load_recommendation: "load_recommendations",
    trip_reminder: "trip_reminders",
    network_update: "network_updates",
    feed_update: "load_recommendations",
    general: true,
  };

  const prefKey = categoryMap[category];

  if (typeof prefKey === "boolean") return prefKey;

  return preferences[prefKey] !== false;
}

export default {
  sendToUser,
  sendLoadRecommendation,
  sendTripCompletionReminder,
  sendBatchTripReminder,
  sendNetworkUpdate,
  sendFeedUpdate,
  getUserPushTokens,
};
