import type { Medication } from "@shared/schema";

/**
 * PillHero Notification System
 * Uses Service Worker for production-ready medication reminders
 * Handles permission requests, scheduling, and fallbacks
 */

// ============================================================================
// SERVICE WORKER REGISTRATION & INITIALIZATION
// ============================================================================

let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;

/**
 * Register the service worker for handling notifications
 * Call this once during app initialization
 */
export async function registerServiceWorker(): Promise<boolean> {
  try {
    // Check if service workers are supported
    if (!("serviceWorker" in navigator)) {
      console.log("[Notifications] Service Workers not supported");
      return false;
    }

    // Register service worker from public directory
    serviceWorkerRegistration = await navigator.serviceWorker.register(
      "/service-worker.js",
      { scope: "/" }
    );

    console.log("[Notifications] Service Worker registered successfully");
    return true;
  } catch (error) {
    console.error("[Notifications] Service Worker registration failed:", error);
    return false;
  }
}

/**
 * Get the registered service worker (for testing/debugging)
 */
export function getServiceWorkerRegistration(): ServiceWorkerRegistration | null {
  return serviceWorkerRegistration;
}

// ============================================================================
// PERMISSION MANAGEMENT
// ============================================================================

/**
 * Request notification permission from the user
 * This shows the browser's permission dialog
 */
export async function requestNotificationPermission(): Promise<boolean> {
  // Check if Notification API is supported
  if (!("Notification" in window)) {
    console.log("[Notifications] Notifications not supported in this browser");
    return false;
  }

  // Already granted
  if (Notification.permission === "granted") {
    console.log("[Notifications] Permission already granted");
    return true;
  }

  // Already denied - don't ask again
  if (Notification.permission === "denied") {
    console.log("[Notifications] Permission denied by user");
    return false;
  }

  // Ask for permission (permission is "default")
  try {
    const permission = await Notification.requestPermission();
    const granted = permission === "granted";
    console.log("[Notifications] Permission request result:", permission);
    return granted;
  } catch (error) {
    console.error("[Notifications] Error requesting permission:", error);
    return false;
  }
}

/**
 * Check current notification permission status
 */
export function getNotificationPermission(): NotificationPermission {
  if (!("Notification" in window)) {
    return "denied";
  }
  return Notification.permission;
}

// ============================================================================
// CORE NOTIFICATION FUNCTIONS (SERVICE WORKER BASED)
// ============================================================================

/**
 * Send a notification through the service worker
 * This is the ONLY way to send notifications (no direct new Notification())
 * @param title - Notification title
 * @param options - NotificationOptions (body, icon, badge, tag, etc.)
 */
async function sendNotificationViaServiceWorker(
  title: string,
  options?: NotificationOptions
): Promise<void> {
  // Check if service worker is registered
  if (!serviceWorkerRegistration) {
    console.warn("[Notifications] Service Worker not registered, cannot send notification");
    return;
  }

  // Check if permission is granted
  if (Notification.permission !== "granted") {
    console.warn("[Notifications] Permission not granted, cannot send notification");
    return;
  }

  try {
    await serviceWorkerRegistration.showNotification(title, {
      icon: "/favicon.png",
      badge: "/favicon.png",
      requireInteraction: true,
      ...options,
    });
    console.log("[Notifications] Sent notification:", title, options?.body);
  } catch (error) {
    console.error("[Notifications] Error sending notification:", error);
  }
}

/**
 * Send a medication reminder notification
 * This shows a notification for a specific medication at a specific time
 */
export async function sendMedicationNotification(
  medication: Medication,
  time: string
): Promise<void> {
  const body = `${medication.name} - ${medication.dosage} (${time})`;
  const tag = `medication-${medication.id}-${time}`;

  // Try service worker first (production)
  if (serviceWorkerRegistration) {
    await sendNotificationViaServiceWorker(
      "💊 Time to take your medication!",
      {
        body,
        tag, // Prevents duplicate notifications
        requireInteraction: true,
      }
    );
  } else if ("Notification" in window && Notification.permission === "granted") {
    // Fallback: Use alert if service worker not available
    fallbackNotification(body);
  }
}

/**
 * Fallback notification using browser alert
 * Used when service workers are not supported
 */
function fallbackNotification(message: string): void {
  // In real app, could use a toast notification instead
  console.log("[Notifications] Fallback alert:", message);
  // Uncomment below for browser alert fallback:
  // alert(`💊 Time to take your medication!\n\n${message}`);
}

// ============================================================================
// SCHEDULING & TIMING
// ============================================================================

interface ScheduledReminder {
  medication: Medication;
  time: string;
  timeoutId: NodeJS.Timeout;
}

let scheduledReminders: ScheduledReminder[] = [];
let notifiedToday: Set<string> = new Set();

/**
 * Parse time string (HH:mm) to minutes since midnight
 */
export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Get current time in minutes since midnight
 */
export function getCurrentTimeInMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Get all medication times (handles both single time and multiple times)
 */
export function getAllMedicationTimes(medication: Medication): string[] {
  if (Array.isArray(medication.times) && medication.times.length > 0) {
    return medication.times as string[];
  }
  return [medication.time];
}

/**
 * Calculate delay (in milliseconds) until a medication should be taken
 * @param medicationTime - Time in HH:mm format
 * @returns Delay in milliseconds, or -1 if time has already passed today
 */
export function calculateDelayUntilMedicationTime(medicationTime: string): number {
  const medicationMinutes = parseTimeToMinutes(medicationTime);
  const currentMinutes = getCurrentTimeInMinutes();
  const minutesUntil = medicationMinutes - currentMinutes;

  if (minutesUntil < 0) {
    // Time already passed today
    return -1;
  }

  return minutesUntil * 60 * 1000; // Convert to milliseconds
}

/**
 * Schedule a notification for a specific medication at a specific time
 * Calculates the exact delay and uses setTimeout to trigger at the right moment
 * @param medication - The medication to remind about
 * @param time - Time in HH:mm format
 * @param callback - Optional callback when notification is triggered
 */
export function scheduleMedicationNotification(
  medication: Medication,
  time: string,
  callback?: () => void
): void {
  const delay = calculateDelayUntilMedicationTime(time);

  // Time has already passed today, skip scheduling
  if (delay < 0) {
    console.log(`[Notifications] Time ${time} already passed today, skipping schedule`);
    return;
  }

  const notificationKey = `${medication.id}-${time}`;

  // Don't reschedule if already notified today
  if (notifiedToday.has(notificationKey)) {
    console.log(`[Notifications] Already notified for ${medication.name} at ${time}`);
    return;
  }

  // Schedule the notification
  const timeoutId = setTimeout(async () => {
    console.log(`[Notifications] Triggering notification for ${medication.name} at ${time}`);
    await sendMedicationNotification(medication, time);
    notifiedToday.add(notificationKey);
    callback?.();
  }, delay);

  scheduledReminders.push({ medication, time, timeoutId });

  const delayMinutes = Math.round(delay / 60000);
  console.log(
    `[Notifications] Scheduled notification for ${medication.name} in ${delayMinutes} minutes`
  );
}

/**
 * Check if a medication is due right now (within 1 minute)
 */
export function isMedicationDueNow(time: string): boolean {
  const medicationMinutes = parseTimeToMinutes(time);
  const currentMinutes = getCurrentTimeInMinutes();
  const minutesDiff = Math.abs(medicationMinutes - currentMinutes);
  return minutesDiff <= 1; // Within 1 minute
}

/**
 * Schedule all pending notifications for the day
 * Call this when medications list changes or app loads
 */
export function scheduleNotificationsForDay(
  medications: Medication[],
  takenMedicationIds: Set<string>
): void {
  // Only schedule if permission is granted
  if (Notification.permission !== "granted") {
    console.log("[Notifications] Permission not granted, skipping scheduling");
    return;
  }

  clearAllScheduledNotifications();

  medications.forEach((med) => {
    // Skip if already taken today
    if (takenMedicationIds.has(med.id)) return;

    const allTimes = getAllMedicationTimes(med);

    allTimes.forEach((time) => {
      // Check if medication is due now
      if (isMedicationDueNow(time)) {
        sendMedicationNotification(med, time);
        notifiedToday.add(`${med.id}-${time}`);
      } else {
        // Schedule for later
        scheduleMedicationNotification(med, time);
      }
    });
  });
}

/**
 * Clear all scheduled notifications
 * Call this when cleaning up or medications change
 */
export function clearAllScheduledNotifications(): void {
  scheduledReminders.forEach(({ timeoutId }) => {
    clearTimeout(timeoutId);
  });
  scheduledReminders = [];
  console.log("[Notifications] Cleared all scheduled notifications");
}

/**
 * Reset the daily notification tracking
 * Call this at the start of each day
 */
export function resetDailyNotifications(): void {
  notifiedToday.clear();
  console.log("[Notifications] Reset daily notification tracking");
}

// ============================================================================
// UPCOMING REMINDERS (FOR UI DISPLAY)
// ============================================================================

/**
 * Get list of upcoming medications in the next hour
 * Used to display "Upcoming Reminders" banner in UI
 */
export function getUpcomingMedications(
  medications: Medication[],
  takenMedicationIds: Set<string>
): Array<{ medication: Medication; time: string; minutesUntil: number }> {
  const currentMinutes = getCurrentTimeInMinutes();
  const upcoming: Array<{ medication: Medication; time: string; minutesUntil: number }> = [];

  medications.forEach((med) => {
    if (takenMedicationIds.has(med.id)) return;

    const allTimes = getAllMedicationTimes(med);

    allTimes.forEach((time) => {
      const medMinutes = parseTimeToMinutes(time);
      const minutesUntil = medMinutes - currentMinutes;

      // Show reminders for next 60 minutes
      if (minutesUntil > 0 && minutesUntil <= 60) {
        upcoming.push({ medication: med, time, minutesUntil });
      }
    });
  });

  return upcoming.sort((a, b) => a.minutesUntil - b.minutesUntil);
}
