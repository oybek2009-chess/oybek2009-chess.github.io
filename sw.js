// Offline support for the portfolio. Bump VERSION when this list or the logic below changes.
const VERSION = 'v14';
const PREFIX = 'oybek-portfolio-';
const CACHE = PREFIX + VERSION;
// On a slow connection, fall back to the cached copy after this long.
const NETWORK_TIMEOUT_MS = 3000;
// After a timeout, the network is known to be slow: for a short while, answer from the cache
// straight away instead of waiting 3s again for each file (page, then CSS/JS, then data.js).
const SLOW_WINDOW_MS = 15000;
let slowUntil = 0;

// The app shell. Keep this a single array literal: tests/data.test.mjs reads it.
const PRECACHE = [
  'index.html',
  'styles.css',
  'fonts/manrope-latin-wght-normal.woff2',
  'fonts/manrope-latin-ext-wght-normal.woff2',
  'app.js',
  'data.js',
  'search.js',
  'route.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'img/about.webp',
  'img/100-oyin.webp',
  'img/aktyorni-top.webp',
  'img/alloma.webp',
  'img/foydali-ilovalar.webp',
  'img/gazeta-dokoni.webp',
  'img/komiks-ai.webp',
  'img/kitob-ustaxonasi.webp',
  'img/kayfiyat.webp',
  'img/kunimiz.webp',
  'img/shaxmat.webp',
  'img/road-to-grandmaster.webp',
  'img/tezyoz.webp',
];

// Absolute paths of this site's own files. The other project sites live under the same
// origin (e.g. /shaxmat/), so everything else is left alone.
const SCOPE = new URL(self.registration.scope).pathname;
const OWN = new Set([SCOPE, ...PRECACHE.map(p => new URL(p, self.registration.scope).pathname)]);
// '/', '/index.html' and '/?utm=…' are all the one page, stored under this key.
const PAGE_KEY = 'index.html';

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
    event.respondWith(staleWhileRevalidate(event));
  }
});

function cacheKey(request) {
  const path = new URL(request.url).pathname;
  return request.mode === 'navigate' || path === SCOPE || path.endsWith('/index.html') ? PAGE_KEY : request;
}

// Fresh when online (new deploys show at once); the cached copy when offline or when the
// network takes longer than NETWORK_TIMEOUT_MS. A late response still refreshes the cache.
async function networkFirst(event) {
  const { request } = event;
  const key = cacheKey(request);
  const cache = await caches.open(CACHE);

  const network = fetch(request).then(response => {
    if (response.ok) event.waitUntil(cache.put(key, response.clone()));
    return response;
  });
  event.waitUntil(network.catch(() => {})); // let a slow response finish updating the cache

  const wait = Date.now() < slowUntil ? 0 : NETWORK_TIMEOUT_MS;
  const timeout = new Promise(resolve => setTimeout(resolve, wait));
  try {
    const response = await Promise.race([network, timeout]);
    if (response) return response;
    slowUntil = Date.now() + SLOW_WINDOW_MS;
  } catch { /* offline: use the cache */ }

  const cached = await cache.match(key, { ignoreSearch: true });
  // Nothing cached yet: keep waiting for the network (or its error).
  return cached || network;
}

// Screenshots and icons: answer from the cache at once and refresh it in the background,
// so a replaced screenshot shows on the next visit without a VERSION bump.
async function staleWhileRevalidate(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request).then(response => {
    if (response.ok) event.waitUntil(cache.put(request, response.clone()));
    return response;
  });
  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }
  return network;
}
