// Kill switch: unregisters any previously installed service worker and
// clears its caches, then reloads any open tabs. This app does not use a
// service worker; the old cache-first version was serving stale index.html
// after every redeploy, causing a blank page (old JS bundle 404s).
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const clientsList = await self.clients.matchAll({ type: 'window' });
      clientsList.forEach((client) => client.navigate(client.url));
    })()
  );
});
