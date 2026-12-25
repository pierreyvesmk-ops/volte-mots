// Réseau d'abord pour recevoir les mises à jour ; copie locale si le téléphone est hors ligne.
const PREFIXE = 'quinte-folle-', CACHE = PREFIXE + '5e1587e9';
const FICHIERS = ["./", "app.js", "config.js", "figtree.woff2", "goutte.js", "icone-180.png", "icone-192.png", "icone-512.png", "index.html", "manifest.webmanifest", "marche.js", "moteur.js", "noyau.js", "qr.svg", "qrcode.js", "reseau.js", "rien.js", "shrikhand.woff2", "sons.js", "woo.js", "zou.js"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
