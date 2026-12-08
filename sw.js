const CACHE_NAME = 'casnhub-v25';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './css/style.css',
  './js/state.js',
  './js/drawer.js',
  './js/explorer.js',
  './js/instansi.js',
  './js/analitik.js',
  './js/linimasa.js',
  './js/compare.js',
  './js/app.js'
];
const DATA_ASSETS = [
  './data/formasi.js',
  './data/tahapan.js',
  './data/updates.js',
  './data/metode-seleksi.js',
  './data/portal-instansi.js',
  './data/pelamar-bkn.js',
  './data/instansi-resmi.js',
  './data/meta.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).then(() => Promise.allSettled(DATA_ASSETS.map((u) => cache.add(u)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for synced CASN data & app shell assets so updates and JS/data shape changes arrive together
  const isData = url.pathname.includes('/data/');
  const isShell = req.mode === 'navigate'
    || (!url.pathname.includes('/assets/logo/') && (url.pathname.endsWith('/') || /\.(js|css|html)$/i.test(url.pathname)));

  if (isData || isShell) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || Response.error()))
    );
    return;
  }

  // Stale-while-revalidate for logos, icons & manifest
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || fetchPromise;
    })
  );
});
