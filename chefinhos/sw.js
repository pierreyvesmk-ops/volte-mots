// Application déplacée : efface sa copie locale et se retire.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.delete('chefinhos-1').then(() => caches.delete('chefinhos-2')).then(() => self.registration.unregister())));
