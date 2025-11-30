/**
 * Firebase Admin SDK initialization
 * 
 * In production, this would use your Firebase service account key.
 * For development/Replit, we provide a simulated implementation that logs notifications.
 * 
 * To use real Firebase:
 * 1. Get your service account key from Firebase Console > Project Settings > Service Accounts
 * 2. Set FIREBASE_SERVICE_ACCOUNT env variable with the JSON content
 * 3. The SDK will automatically initialize with real credentials
 */

let initialized = false;
let messaging: any = null;
let admin: any = null;

/**
 * Initialize Firebase Admin SDK
 */
export async function initializeFirebase(): Promise<void> {
  if (initialized) {
    console.log('[Firebase] Already initialized');
    return;
  }

  try {
    // Try to import firebase-admin
    if (!admin) {
      try {
        admin = await import('firebase-admin');
      } catch (e) {
        console.log('[Firebase] firebase-admin not available, using simulated mode');
        initializeSimulated();
        return;
      }
    }

    // Try to use service account from environment if available
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
    
    if (serviceAccountJson && admin) {
      try {
        const serviceAccount = JSON.parse(serviceAccountJson);
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
        messaging = admin.messaging();
        initialized = true;
        console.log('[Firebase] ✅ Initialized with Firebase Admin SDK');
      } catch (parseError) {
        console.error('[Firebase] Failed to parse FIREBASE_SERVICE_ACCOUNT:', parseError);
        initializeSimulated();
      }
    } else {
      // Use simulated mode for development
      initializeSimulated();
    }
  } catch (error) {
    console.error('[Firebase] Initialization error:', error);
    initializeSimulated();
  }
}

function initializeSimulated(): void {
  // In simulated mode, we mock the messaging functionality
  // This allows development without real Firebase credentials
  messaging = {
    send: async (message: any) => {
      console.log('[Firebase] (Simulated) Message sent:', JSON.stringify(message, null, 2));
      return 'simulated-message-id-' + Date.now();
    },
    sendMulticast: async (message: any) => {
      console.log('[Firebase] (Simulated) Multicast sent:', JSON.stringify(message, null, 2));
      return { successCount: message.tokens?.length || 1, failureCount: 0, responses: [] };
    },
  };
  
  initialized = true;
  console.log('[Firebase] ✅ Initialized in simulated mode (no credentials provided)');
}

/**
 * Send FCM message to a user
 */
export async function sendFCMNotification(
  fcmToken: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<string | null> {
  // Ensure Firebase is initialized
  if (!messaging) {
    await initializeFirebase();
  }

  if (!messaging) {
    console.error('[Firebase] Messaging not initialized');
    return null;
  }

  try {
    const message = {
      notification: {
        title,
        body,
      },
      data: data || {},
      token: fcmToken,
      webpush: {
        notification: {
          title,
          body,
          icon: '/favicon.png',
          badge: '/favicon.png',
        },
        fcmOptions: {
          link: '/',
        },
      },
    };

    const messageId = await messaging.send(message);
    console.log('[Firebase] ✅ Notification sent:', {
      messageId,
      token: fcmToken.substring(0, 20) + '...',
      title,
      body,
    });
    return messageId;
  } catch (error: any) {
    console.error('[Firebase] Error sending notification:', error.message);
    return null;
  }
}

/**
 * Send FCM message to multiple users
 */
export async function sendFCMNotificationBatch(
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<{ successCount: number; failureCount: number }> {
  // Ensure Firebase is initialized
  if (!messaging) {
    await initializeFirebase();
  }

  if (!messaging) {
    console.error('[Firebase] Messaging not initialized');
    return { successCount: 0, failureCount: tokens.length };
  }

  if (tokens.length === 0) {
    return { successCount: 0, failureCount: 0 };
  }

  try {
    const message = {
      notification: {
        title,
        body,
      },
      data: data || {},
      tokens: tokens,
      webpush: {
        notification: {
          title,
          body,
          icon: '/favicon.png',
          badge: '/favicon.png',
        },
        fcmOptions: {
          link: '/',
        },
      },
    };

    const response = await messaging.sendMulticast(message);
    console.log('[Firebase] ✅ Batch notification sent:', {
      successCount: response.successCount,
      failureCount: response.failureCount,
      title,
      body,
    });
    return { successCount: response.successCount, failureCount: response.failureCount };
  } catch (error: any) {
    console.error('[Firebase] Error sending batch notification:', error.message);
    return { successCount: 0, failureCount: tokens.length };
  }
}

/**
 * Get Firebase messaging instance
 */
export async function getMessaging(): Promise<any> {
  if (!initialized) {
    await initializeFirebase();
  }
  return messaging;
}

// Initialize Firebase when this module is imported
initializeFirebase().catch(error => {
  console.error('[Firebase] Failed to initialize:', error);
});
