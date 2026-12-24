/* Service worker — makes the web UI installable as an app (PWA).
 * Network-first for the UI shell so updates arrive immediately; the cache is
 * only a fallback that lets the app open when the server is unreachable.
 * /api/* (SSE stream, login, control) is never touched. */
const CACHE = 'n1mm-rotor-v2.17.1';
const SHELL = ['/index.html', '/style.css', '/app.js', '/manifest.webmanifest',
               '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin ||
      url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
                   .then(r => r || caches.match('/index.html')))
  );
});
