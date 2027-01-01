// Réseau d'abord, en contournant la mémoire du navigateur (GitHub la laisse servir une copie vieille de 10 minutes) ; copie locale si le téléphone est hors ligne.
const VERSION = '1.7', CACHE = 'aide-kine-v' + VERSION;
const FICHIERS = ['./', 'index.html', 'style.css', 'calculs.js', 'noyau.js', 'metronome.js', 'tempo.js', 'force.js', 'timer.js', 'app.js', 'qr.svg', 'barlow-500.woff2', 'barlow-700.woff2', 'barlow-condensed-700.woff2', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'apercu.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const vieux = (await caches.keys()).filter(k => k.startsWith('aide-kine-') && k !== CACHE); await Promise.all(vieux.map(k => caches.delete(k))); await clients.claim();
  // Les versions sans numéro ne savent pas se recharger seules : on le fait pour elles, sans attendre la fin (la page a besoin de ce service actif).
  if (vieux.includes('aide-kine-1')) clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.navigate(c.url).catch(() => {})));
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || e.request.url.includes('version.txt')) return;
  const local = () => caches.match(e.request, { ignoreSearch: true });
  const reseau = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request.url.split('?')[0], c)); } return r; });
  // Réseau absent ou trop lent (sous-sol, stade) : après 2,5 s, la copie locale prend le relais.
  const lent = new Promise(ok => setTimeout(ok, 2500)).then(local).then(r => r || reseau);
  e.respondWith(Promise.race([reseau.catch(async x => { const r = await local(); if (r) return r; throw x; }), lent]));
});
