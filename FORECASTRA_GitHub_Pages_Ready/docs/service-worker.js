/* FORECASTRA Web Push receiver. Keep every push visible to the user. */
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch { payload = { title: 'FORECASTRA hazard update', body: event.data ? event.data.text() : 'A new hazard update is available.' }; }
  const title = String(payload.title || 'FORECASTRA hazard update').slice(0, 120);
  const options = {
    body: String(payload.body || 'Open FORECASTRA to review the latest source information.').slice(0, 300),
    icon: new URL('./icon.svg?v=20261217-full-globe-icon-v4', self.location.href).href,
    badge: new URL('./icon.svg?v=20261217-full-globe-icon-v4', self.location.href).href,
    tag: String(payload.tag || payload.eventKey || 'forecastra-hazard').slice(0, 100),
    renotify: false,
    data: { url: payload.url || './?page=Notification', source: payload.source || 'FORECASTRA' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || './?page=Notification', self.location.href).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client) {
        if ('navigate' in client) await client.navigate(target);
        return client.focus();
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
