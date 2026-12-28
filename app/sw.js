// Généré par construire.mjs : mise en cache pour l'usage hors ligne
const CACHE = 'ludokit-e631b3cf8a';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...["index.html","style.css","app.js","calcul.js","fiches.js","langues.js","scan.js","chiffres.js","manifest.webmanifest","icone-192.png","icone-512.png"]].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ludokit-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Le lecteur de chiffres, volumineux, est mis de côté à sa première utilisation et survit aux mises à jour
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request).then(rep => {
  if (rep.ok && e.request.url.includes('/vendor/')) { const copie = rep.clone(); caches.open('lecteur-v1').then(c => c.put(e.request, copie)); }
  return rep;
}))));
