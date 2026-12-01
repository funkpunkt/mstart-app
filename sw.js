// Offline-Cache. Beim Installieren am HTTP-Cache vorbei laden, sonst landen alte Dateien im neuen Cache.
// Bei jeder Änderung an App-Dateien CACHE hochzählen.
const CACHE = 'mstart-0.5.1';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'algorithm.js', 'sources.js', 'glossary.js', 'flowchart.js', 'scanner.js', 'cases.js', 'sync.js', 'lookup.js',
  'vendor/jsQR.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Cache zuerst (Einsatz: sofort und offline verfügbar), im Hintergrund aktualisieren.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(e.request.url, { cache: 'no-cache' }).then((res) => {
      if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
