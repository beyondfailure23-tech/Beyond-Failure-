const CACHE = 'beyond-failure-v5';
const ASSETS = [
  './index.html',
  './manifest.json'
];
// Optional files: cached if present, never block install if one is missing
const OPTIONAL_ASSETS = [
  './logo-splash.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll(ASSETS);
      await Promise.all(OPTIONAL_ASSETS.map(url => c.add(url).catch(() => {})));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  // Never cache Google APIs, Sheets, Scripts
  if (
    e.request.method !== 'GET' ||
    e.request.url.includes('googleapis') ||
    e.request.url.includes('gviz') ||
    e.request.url.includes('script.google') ||
    e.request.url.includes('googletagmanager') ||
    e.request.url.includes('drive.google')
  ) return;

  e.respondWith(
    fetch(e.request)
      .then(res => {
        const resClone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, resClone));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// Auto update check every 30 minutes
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
