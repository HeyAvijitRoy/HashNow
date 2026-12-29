// Network first, so visitors always get the latest version; cache when offline.
// Add new site files to ASSETS or they will not be available offline.
// The versions here and in index.html are written by tools/stamp.js.
const PREFIX = 'hashnow-';
const CACHE = `${PREFIX}cf4c7a0068`;
const ASSETS = [
  './',
  'index.html',
  'guide/',
  'site.webmanifest',
  'css/style.css?v=6a45fca971',
  'fonts/work-sans.woff2',
  'js/theme.js?v=35cf27ab97',
  'js/analytics.js?v=8efcc36f52',
  'js/hasher.js?v=1fdfe0b069',
  'js/checksums.js?v=2d715a8cfa',
  'js/script.js?v=f84efb51d2',
  'js/hash-wasm/md5.umd.min.js?v=b437f79fef',
  'js/hash-wasm/sha1.umd.min.js?v=ece1527df7',
  'js/hash-wasm/sha256.umd.min.js?v=0ab0ba5a82',
  'js/hash-wasm/sha512.umd.min.js?v=ef8bd02935',
  'images/by-avropi-labs-for-light.svg',
  'images/by-avropi-labs-for-dark.svg',
  'images/paypal-wordmark.svg',
  'images/ko-fi-wordmark.avif',
  'icons/hashnow-32.png',
  'icons/hashnow-128.png',
  'icons/hashnow-180.png',
  'icons/hashnow-256.png',
  'icons/hashnow-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  // The origin can host other sites, so only remove HashNow's own old caches.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(networkFirst(request));
  }
});
