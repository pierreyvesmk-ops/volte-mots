// Réseau d'abord pour recevoir les mises à jour ; copie locale si le téléphone est hors ligne.
const PREFIXE = 'quinte-folle-', CACHE = PREFIXE + '9eb31594';
const FICHIERS = ["./", "ailleurs.js", "app.js", "config.js", "figtree.woff2", "goutte.js", "icone-180.png", "icone-192.png", "icone-512.png", "index.html", "manifest.webmanifest", "marche.js", "moteur.js", "noyau.js", "qr.svg", "qrcode.js", "reseau.js", "rien.js", "shrikhand.woff2", "sons.js", "woo.js", "zou.js", "au-bercail/albert.woff2", "au-bercail/app.js", "au-bercail/bagel.woff2", "au-bercail/config.js", "au-bercail/", "au-bercail/ligne.js", "au-bercail/moteur.js", "au-bercail/plateau.js", "au-bercail/qrcode.js", "au-bercail/reseau.js", "au-bercail/sons.js", "au-bercail/style.css", "volte-mots/enigmes.js", "volte-mots/", "volte-mots/installer.js", "volte-mots/jeu.js", "volte-mots/lilita.woff2", "volte-mots/nunito.woff2"];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
