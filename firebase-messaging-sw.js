/* FCM background notification service worker. Replace config values below. */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyCGGJMgO5FXPcHzT_wyXSV3ajvkg2eSBDU",
  authDomain: "happynest-as-academy.firebaseapp.com",
  projectId: "happynest-as-academy",
  storageBucket: "happynest-as-academy.firebasestorage.app",
  messagingSenderId: "1023689185841",
  appId: "1:1023689185841:web:702434c1ca721d1c99d310",
  measurementId: "G-41HETGE21T"
});
const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || 'HappyNest Academy';
  const options = {
    body: payload.notification?.body || payload.data?.body || 'You have a new update.',
    icon: '/assets/happynest-logo.webp',
    badge: '/assets/happynest-logo.webp',
    data: { url: payload.fcmOptions?.link || payload.data?.url || '/' }
  };
  self.registration.showNotification(title, options);
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    for (const client of windows) if ('focus' in client) { client.navigate(target); return client.focus(); }
    return clients.openWindow(target);
  }));
});
