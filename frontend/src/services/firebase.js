import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

// Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAjg8CyNUK3q41TWcO9b9xTRWezt3vbgps",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "abby-73b56.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "abby-73b56",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "abby-73b56.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "556313181535",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:556313181535:web:792e4fb726c936f2008aea",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-Y9D7MSW94G"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// VAPID key for push notifications (Public Key)
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || "BEBQKUtG_ZFlZZxoiwJ0HLKmfOnb7Y71FJS_RjJSw2dDHLMw-Jrpd_89jnAjT2WyM38nWTstjhKNGCYMUJ1oyOI";

/**
 * Request notification permission and get FCM token
 */
export async function requestNotificationPermission() {
  try {
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      console.log('Notification permission granted.');
      const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: await navigator.serviceWorker.register('/firebase-messaging-sw.js')
      });
      
      if (token) {
        console.log('FCM Token:', token);
        return token;
      } else {
        console.log('No registration token available.');
        return null;
      }
    } else {
      console.log('Notification permission denied.');
      return null;
    }
  } catch (error) {
    console.error('Error getting notification permission:', error);
    return null;
  }
}

/**
 * Listen for foreground messages
 */
export function onForegroundMessage(callback) {
  return onMessage(messaging, (payload) => {
    console.log('Foreground message received:', payload);
    
    // Show browser notification
    if (Notification.permission === 'granted') {
      new Notification(payload.notification.title, {
        body: payload.notification.body,
        icon: '/logo.png',
        badge: '/logo.png',
        data: payload.data
      });
    }
    
    // Call callback with payload
    if (callback) {
      callback(payload);
    }
  });
}

export { messaging };

