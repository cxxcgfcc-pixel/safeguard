self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow('/')))); });
// Closed-app push (FCM web). Payload comes as { notification: { title, body }, data: {...} }.
self.addEventListener('push', (e) => {
  let p = {}; try { p = e.data ? e.data.json() : {}; } catch (x) { p = {}; }
  const n = p.notification || {}; const title = n.title || 'SafeGuard'; const body = n.body || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    if (list.some((c) => c.visibilityState === 'visible')) return; // the page shows its own banner
    return self.registration.showNotification(title, { body, icon: '/icon-192.png', badge: '/favicon-48.png', tag: (p.data && p.data.chatId) || 'sg', renotify: true, data: p.data || {} });
  }));
});
