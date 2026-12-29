// Réseau d'abord pour recevoir les mises à jour ; copie locale si le téléphone est hors ligne.
const CACHE = 'chefinhos-1';
const FICHIERS = ['./', 'index.html', 'grandstander.woff2', 'figtree.woff2', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'sucettes.webp', 'pao.webp', 'focaccia.webp', 'paleron.webp', 'ecrase.webp', 'fromages.webp', 'buche.webp', 'raisins.webp', 'boissons.webp'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
