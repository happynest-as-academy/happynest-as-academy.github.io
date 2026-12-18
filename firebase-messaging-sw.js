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


// HappyNest PWA offline shell. This worker also handles Firebase Messaging.
const HAPPYNEST_CACHE = 'happynest-shell-v4';
const HAPPYNEST_SHELL = ['./','./index.html','./about.html','./courses.html','./resources.html','./events-gallery.html','./contact.html','./styles.css','./script.js','./events-gallery.js','./reviews.js','./promo.js','./cbse-hindi-coaching.html','./dbhps-exam-preparation.html','./spoken-hindi.html','./assets/fonts/nunito-latin-wght-normal.woff2','./assets/fonts/fredoka-latin-wght-normal.woff2','./site.webmanifest','./assets/happynest-logo.webp','./assets/pwa-icon-192.png','./assets/pwa-icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(HAPPYNEST_CACHE).then(cache => cache.addAll(HAPPYNEST_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('happynest-shell-') && key !== HAPPYNEST_CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => { const copy=response.clone(); caches.open(HAPPYNEST_CACHE).then(cache=>cache.put(request,copy)); return response; }).catch(() => caches.match(request).then(cached=>cached || caches.match('./index.html'))));
    return;
  }
  if (new URL(request.url).pathname.endsWith('.json')) {
    event.respondWith(fetch(request).then(response => { if(response.ok){const copy=response.clone();caches.open(HAPPYNEST_CACHE).then(cache=>cache.put(request,copy));} return response; }).catch(() => caches.match(request)));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => { if(response.ok){const copy=response.clone();caches.open(HAPPYNEST_CACHE).then(cache=>cache.put(request,copy));} return response; })));
});
