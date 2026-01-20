// Firebase Messaging Service Worker
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Initialize Firebase in service worker
firebase.initializeApp({
  apiKey: "AIzaSyAjg8CyNUK3q41TWcO9b9xTRWezt3vbgps",
  authDomain: "abby-73b56.firebaseapp.com",
  projectId: "abby-73b56",
  storageBucket: "abby-73b56.firebasestorage.app",
  messagingSenderId: "556313181535",
  appId: "1:556313181535:web:792e4fb726c936f2008aea"
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('Received background message:', payload);
  
  const notificationTitle = payload.notification.title || 'Abby Agent';
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png',
    badge: '/logo.png',
    data: payload.data,
    tag: payload.data?.notificationId || 'default',
    requireInteraction: true
  };

  // Also forward the payload to any open client tabs so the UI can update in real-time
  // even when the message was handled by the service worker.
  self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((clientList) => {
      clientList.forEach((client) => {
        client.postMessage({ type: 'FCM_BACKGROUND_MESSAGE', payload });
      });
    })
    .catch((err) => console.error('Error posting message to clients:', err));

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  event.notification.close();
  
  // Open the app when notification is clicked
  event.waitUntil(
    clients.openWindow('/')
  );
});

