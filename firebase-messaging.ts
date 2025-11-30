// Firebase Cloud Messaging (FCM) implementation
// Handles device registration and push notification permissions

import { initializeFirebase } from "./firebase-config";

let messagingInstance: any = null;

/**
 * Initialize Firebase Messaging
 */
async function getMessaging() {
  if (!messagingInstance) {
    try {
      const firebase = await initializeFirebase();
      messagingInstance = firebase.messaging();
      console.log("[FCM] Messaging initialized");
    } catch (error) {
      console.error("[FCM] Failed to initialize messaging:", error);
      return null;
    }
  }
  return messagingInstance;
}

/**
 * Request notification permission and get FCM token
 */
export async function requestNotificationPermissionAndGetToken(): Promise<string | null> {
  try {
    // Check if browser supports notifications
    if (!("Notification" in window)) {
      console.log("[FCM] Notifications not supported");
      return null;
    }

    // Get messaging instance
    const messaging = await getMessaging();
    if (!messaging) {
      console.log("[FCM] Messaging not available");
      return null;
    }

    // Request permission
    console.log("[FCM] Requesting notification permission...");
    const permission = await Notification.requestPermission();
    
    if (permission === "granted") {
      console.log("[FCM] Permission granted");
      
      // Get FCM token
      try {
        const token = await messaging.getToken({
          vapidKey: "BHj-_eL2Jqj3Q4r5S6t7U8v9W0x1Y2z3A4b5C6d7E8f9G0h1I2j3K4l5M6n7O8p9"
        });
        
        if (token) {
          console.log("[FCM] Token received:", token.substring(0, 20) + "...");
          return token;
        }
      } catch (error) {
        console.error("[FCM] Failed to get token:", error);
      }
    } else if (permission === "denied") {
      console.log("[FCM] Permission denied");
    }
    
    return null;
  } catch (error) {
    console.error("[FCM] Error requesting permission:", error);
    return null;
  }
}

/**
 * Get current FCM token (without requesting permission)
 */
export async function getCurrentFCMToken(): Promise<string | null> {
  try {
    if (Notification.permission !== "granted") {
      console.log("[FCM] Permission not granted, cannot get token");
      return null;
    }

    const messaging = await getMessaging();
    if (!messaging) return null;

    const token = await messaging.getToken({
      vapidKey: "BHj-_eL2Jqj3Q4r5S6t7U8v9W0x1Y2z3A4b5C6d7E8f9G0h1I2j3K4l5M6n7O8p9"
    });

    return token || null;
  } catch (error) {
    console.error("[FCM] Failed to get token:", error);
    return null;
  }
}

/**
 * Set up message handler for when notifications arrive while app is in focus
 */
export async function setupMessageHandler(callback?: (payload: any) => void) {
  try {
    const messaging = await getMessaging();
    if (!messaging) return;

    messaging.onMessage((payload: any) => {
      console.log("[FCM] Message received in foreground:", payload);
      
      // Show notification in foreground
      if (payload.notification) {
        new Notification(payload.notification.title, {
          body: payload.notification.body,
          icon: payload.notification.icon || "/favicon.png",
          badge: payload.notification.icon || "/favicon.png",
        });
      }

      // Call custom callback if provided
      callback?.(payload);
    });

    console.log("[FCM] Message handler set up");
  } catch (error) {
    console.error("[FCM] Failed to set up message handler:", error);
  }
}

/**
 * Check if device is ready for FCM
 */
export async function isDeviceReadyForFCM(): Promise<boolean> {
  try {
    if (!("Notification" in window)) {
      console.log("[FCM] Notifications not supported");
      return false;
    }

    if (!("serviceWorker" in navigator)) {
      console.log("[FCM] Service Workers not supported");
      return false;
    }

    // Check if service worker is registered
    const registrations = await navigator.serviceWorker.getRegistrations();
    const hasServiceWorker = registrations.some(reg => 
      reg.scope.includes("/") || reg.active?.scriptURL.includes("firebase-messaging-sw")
    );

    return hasServiceWorker;
  } catch (error) {
    console.error("[FCM] Error checking device readiness:", error);
    return false;
  }
}
