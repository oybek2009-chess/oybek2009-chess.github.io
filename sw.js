// Offline support for the portfolio. Bump VERSION when this list changes or a screenshot or
// icon is replaced (those are served cache-first, so the old copy would stay otherwise).
const VERSION = 'v1';
const PREFIX = 'oybek-portfolio-';
const CACHE = PREFIX + VERSION;

// The app shell. Keep this a single array literal: tests/data.test.mjs reads it.
const PRECACHE = [
  './',
  'styles.css',
  'app.js',
  'data.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'img/100-oyin.webp',
  'img/aktyorni-top.webp',
  'img/alloma.webp',
  'img/foydali-ilovalar.webp',
  'img/gazeta-dokoni.webp',
  'img/kunimiz.webp',
  'img/shaxmat.webp',
  'img/tezyoz.webp',
];

// Absolute paths of this site's own files. The other project sites live under the same
// origin (e.g. /shaxmat/), so everything else is left alone.
const OWN = new Set(PRECACHE.map(p => new URL(p, self.registration.scope).pathname));
OWN.add(new URL('index.html', self.registration.scope).pathname);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // 'reload' skips the HTTP cache so a new version never precaches stale files.
      .then(cache => cache.addAll(PRECACHE.map(p => new Request(p, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      // Only our own old versions: sibling projects on this origin have caches too.
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(PREFIX) && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !OWN.has(url.pathname)) return;

  if (request.mode === 'navigate' || /\.(html|js|css|webmanifest)$/.test(url.pathname)) {
    event.respondWith(networkFirst(event));
  } else if (/\.(webp|png)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(event));
  }
});

// Fresh when online (new deploys show at once), cached copy when offline.
async function networkFirst(event) {
  const { request } = event;
  // Every page navigation (/, /index.html, /?utm=…) is the one page, stored as './'.
  const key = request.mode === 'navigate' ? './' : request;
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) event.waitUntil(cache.put(key, response.clone()));
    return response;
  } catch (err) {
    const cached = await cache.match(key, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}

// Screenshots and icons rarely change; serve them from the cache when we have them.
async function cacheFirst(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) event.waitUntil(cache.put(request, response.clone()));
  return response;
}
