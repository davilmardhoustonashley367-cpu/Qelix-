// Qelix Service Worker — offline shell
const CACHE = 'qelix-v15';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(clients.claim()); });
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request).then(hit => {
        const net = fetch(e.request).then(res => {
          if (res && res.status === 200 && e.request.method === 'GET' &&
              (e.request.url.startsWith(self.location.origin) || e.request.url.includes('gstatic.com') || e.request.url.includes('tailwindcss.com'))) {
            cache.put(e.request, res.clone());
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
