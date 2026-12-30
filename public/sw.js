/* Aziz&co. Service Worker — Background Web Push Order Alerts */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'New Order on Aziz&co.',
    body: 'Open the Owner Dashboard to review and confirm this order.',
    tag: 'az-order-push',
    url: '/owner?tab=orders',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : payload.title,
          body: typeof parsed.body === 'string' && parsed.body.trim() ? parsed.body.trim() : payload.body,
          tag: typeof parsed.tag === 'string' && parsed.tag.trim() ? parsed.tag.trim() : payload.tag,
          url: typeof parsed.url === 'string' && parsed.url.startsWith('/') ? parsed.url : payload.url,
        };
      }
    } catch {
      const text = event.data.text();
      if (text && text.trim()) {
        payload.body = text.trim();
      }
    }
  }

  const notificationOptions = {
    body: payload.body,
    icon: '/favicon-192x192.png',
    badge: '/favicon-48x48.png',
    tag: payload.tag,
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [300, 120, 300, 120, 420],
    data: { url: payload.url },
    actions: [
      { action: 'open', title: 'View Order' },
    ],
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title, notificationOptions),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          try {
            client.postMessage({
              type: 'AZ_PUSH_ORDER_ALERT',
              title: payload.title,
              body: payload.body,
              tag: payload.tag,
              url: payload.url,
            });
          } catch {
            // ignore client messaging errors
          }
        }
      }),
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = event.notification && event.notification.data && typeof event.notification.data.url === 'string'
    ? event.notification.data.url
    : '/owner?tab=orders';
  const targetUrl = rawUrl.startsWith('/') ? rawUrl : '/owner?tab=orders';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        try {
          const clientUrl = new URL(client.url);
          const nextUrl = new URL(targetUrl, self.location.origin);
          if (clientUrl.origin === self.location.origin && 'focus' in client) {
            if ('navigate' in client && (clientUrl.pathname !== nextUrl.pathname || clientUrl.search !== nextUrl.search)) {
              client.navigate(targetUrl).catch(() => {});
            }
            return client.focus();
          }
        } catch {
          // ignore malformed client URL
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
