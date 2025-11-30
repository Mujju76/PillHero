import cron from 'node-cron';
import { storage } from './storage';
import { sendFCMNotification } from './firebase';
import { format } from 'date-fns';

console.log('[Scheduler] Initializing medication notification scheduler...');

let schedulerTask: any = null;

/**
 * Parse time string (HH:mm) to minutes since midnight
 */
function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Get current time in minutes since midnight
 */
function getCurrentTimeInMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/**
 * Check if a medication time matches current time (within 1 minute window)
 */
function isTimeNow(medicationTime: string): boolean {
  const medicationMinutes = parseTimeToMinutes(medicationTime);
  const currentMinutes = getCurrentTimeInMinutes();
  return Math.abs(medicationMinutes - currentMinutes) <= 1;
}

/**
 * Check if medication is due today based on frequency interval
 */
function isMedicationDueToday(medication: any, today: string): boolean {
  const frequencyInterval = medication.frequencyInterval || 1;
  
  // Daily medications are always due
  if (frequencyInterval === 1) {
    return true;
  }

  // For interval-based medications, check if today is a valid day
  const startDate = new Date(medication.startDate || today);
  const currentDate = new Date(today);
  
  // Calculate days since start
  const timeDiff = currentDate.getTime() - startDate.getTime();
  const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  
  // Due every X days means due on day 0, X, 2X, 3X, etc.
  return daysDiff % frequencyInterval === 0;
}

/**
 * Main scheduler function - runs every minute
 */
async function checkAndSendNotifications(): Promise<void> {
  try {
    const now = new Date();
    const currentTime = format(now, 'HH:mm');
    const today = format(now, 'yyyy-MM-dd');

    // Only log once per minute to avoid spam
    if (now.getSeconds() === 0) {
      console.log(`[Scheduler] Checking for medications due at ${currentTime} (${today})`);
    }

    // Get all users from database
    const allUsers = await storage.getAllUsers?.();
    if (!allUsers || allUsers.length === 0) {
      return;
    }

    // Check each user's medications
    for (const user of allUsers) {
      // Skip if notifications are disabled or no FCM token
      if (!user.notificationsEnabled || !user.fcmToken) {
        continue;
      }

      // Get user's medications
      const medications = await storage.getMedications(user.id);
      if (!medications || medications.length === 0) {
        continue;
      }

      // Check each medication's schedule
      for (const med of medications) {
        if (!med.active) continue;

        // Check if medication is due today based on frequency interval
        if (!isMedicationDueToday(med, today)) {
          continue;
        }

        // Check if this medication is due now
        const times = Array.isArray(med.times) ? med.times : [med.time];
        for (const medTime of times) {
          if (isTimeNow(medTime)) {
            // Send notification
            await sendFCMNotification(
              user.fcmToken,
              `💊 ${med.name}`,
              `It's time to take ${med.name} (${med.dosage}). Tap to mark as taken.`,
              {
                medicationId: med.id,
                medicationName: med.name,
                dosage: med.dosage,
                timestamp: new Date().toISOString(),
              }
            );
          }
        }
      }
    }
  } catch (error) {
    console.error('[Scheduler] Error in checkAndSendNotifications:', error);
  }
}

/**
 * Start the scheduler
 */
export function startScheduler(): void {
  if (schedulerTask) {
    console.log('[Scheduler] Scheduler already running');
    return;
  }

  // Run every minute
  schedulerTask = cron.schedule('* * * * *', async () => {
    await checkAndSendNotifications();
  });

  console.log('[Scheduler] ✅ Scheduler started - will check for medications every minute');
}

/**
 * Stop the scheduler
 */
export function stopScheduler(): void {
  if (schedulerTask) {
    schedulerTask.stop();
    schedulerTask = null;
    console.log('[Scheduler] Scheduler stopped');
  }
}

/**
 * Get scheduler status
 */
export function getSchedulerStatus(): string {
  return schedulerTask ? 'running' : 'stopped';
}

// Start scheduler when this module is imported
startScheduler();
