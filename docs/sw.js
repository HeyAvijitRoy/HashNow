// Network first, so visitors always get the latest version; cache when offline.
// Add new site files to ASSETS or they will not be available offline.
const PREFIX = 'hashnow-';
const CACHE = `${PREFIX}v1`;
const ASSETS = [
  './',
  'index.html',
  'site.webmanifest',
  'css/style.css',
  'fonts/work-sans.woff2',
  'js/theme.js',
  'js/hasher.js',
  'js/script.js',
  'js/hash-wasm/md5.umd.min.js',
  'js/hash-wasm/sha1.umd.min.js',
  'js/hash-wasm/sha256.umd.min.js',
  'js/hash-wasm/sha512.umd.min.js',
  'images/by-avropi-labs-for-light.svg',
  'images/by-avropi-labs-for-dark.svg',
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
    const cached = await cache.match(request, { ignoreSearch: true });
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
