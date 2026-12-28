// Réseau d'abord pour recevoir les mises à jour ; copie locale si le téléphone est hors ligne ou si le réseau traîne plus de 2,5 s (sous-sol d'un magasin).
const PREFIXE = 'bon-compte-', CACHE = PREFIXE + '32e95dbe';
const FICHIERS = ["./", "albert.woff2", "app.js", "barlow-condensed-700.woff2", "catalogue.js", "comptes.js", "config.js", "fusion.js", "icone-180.png", "icone-192.png", "icone-512.png", "index.html", "manifest.webmanifest", "qrcode.js", "reseau.js", "style.css"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.includes('version.txt')) return;
  const local = () => caches.match(e.request, { ignoreSearch: true });
  const reseau = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request.url.split(/[?#]/)[0], c)); } return r; });
  const lent = new Promise(ok => setTimeout(ok, 2500)).then(local).then(r => r || reseau);
  e.respondWith(Promise.race([reseau.catch(async x => { const r = await local(); if (r) return r; throw x; }), lent]));
});
