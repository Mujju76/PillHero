// Firebase configuration for Cloud Messaging
// Initialize Firebase and get messaging instance

const firebaseConfig = {
  apiKey: "AIzaSyC4BjD6v8x2kL5mN9pQ4rS7tU0vW3yZ1aB",
  authDomain: "pillhero-app.firebaseapp.com",
  projectId: "pillhero-app",
  storageBucket: "pillhero-app.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123def456ghi789",
  measurementId: "G-ABCDEFGHIJ"
};

// Initialize Firebase
declare global {
  interface Window {
    firebase?: any;
  }
}

export async function initializeFirebase() {
  try {
    // Check if Firebase is already loaded via CDN
    if (typeof window !== 'undefined' && window.firebase) {
      console.log("[Firebase] Already loaded via CDN");
      return window.firebase;
    }

    // Load Firebase dynamically
    if (typeof window !== 'undefined') {
      // Firebase will be loaded from CDN in index.html
      console.log("[Firebase] Waiting for Firebase to load...");
      
      // Return a promise that resolves when Firebase is available
      return new Promise((resolve, reject) => {
        const checkFirebase = setInterval(() => {
          if (window.firebase) {
            clearInterval(checkFirebase);
            console.log("[Firebase] Firebase loaded successfully");
            resolve(window.firebase);
          }
        }, 100);
        
        // Timeout after 10 seconds
        setTimeout(() => {
          clearInterval(checkFirebase);
          reject(new Error("Firebase failed to load"));
        }, 10000);
      });
    }
  } catch (error) {
    console.error("[Firebase] Initialization failed:", error);
    throw error;
  }
}

export function getFirebaseConfig() {
  return firebaseConfig;
}
