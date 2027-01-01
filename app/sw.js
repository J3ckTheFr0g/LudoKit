// Généré par construire.mjs : mise en cache pour l'usage hors ligne
const CACHE = 'ludokit-4a05de5a13';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...["index.html","style.css","app.js","calcul.js","fiches.js","langues.js","perso.js","couleurs.js","recherche.js","avatars.js","animations.js","victoire.js","infobox.js","enligne.js","reglages.js","regles.js","catalogue.json","documents.js","liens-regles.json","manifest.webmanifest","icone-192.png","icone-512.png"]].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n === 'lecteur-v1' || n.startsWith('ludokit-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request))));
