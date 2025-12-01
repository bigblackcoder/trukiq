/**
 * Notifications Service - Central Export
 * Story 5.6: Push Notification Setup
 */

export {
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
} from "./NotificationService";

export { useNotifications } from "./useNotifications";
