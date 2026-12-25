/*
 * Pocmon service worker — notifications only.
 *
 * Its sole job is to let the app show real OS / mobile notifications through
 * registration.showNotification(). The plain `new Notification()` constructor
 * is unsupported on Android Chrome (and unreliable elsewhere), so routing
 * through the service worker is what actually surfaces them in the system
 * notification centre. No caching or offline behaviour is added here.
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Focus (or open) the app when a notification is tapped.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/');
      return undefined;
    }),
  );
});
