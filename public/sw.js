// DiceWork service worker: makes the app installable and playable offline.
//
// Strategy: stale-while-revalidate. The app starts instantly from the cache and
// fetches the latest version in the background; that version is used on the next launch.
// Bump CACHE when the list of files below changes.
const CACHE = 'dicework-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate';
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // pages: ignore the query string (e.g. ?seed=42) and always answer with the app shell
    const cached = await cache.match(isPage ? './index.html' : req, { ignoreSearch: isPage });
    const network = fetch(req)
      .then((res) => {
        if (res.ok) cache.put(isPage ? './index.html' : req, res.clone());
        return res;
      })
      .catch(() => cached);
    if (cached) {
      event.waitUntil(network);
      return cached;
    }
    return network;
  })());
});
