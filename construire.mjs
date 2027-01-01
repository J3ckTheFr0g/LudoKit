// Produit les fiches de l'application, son cache hors ligne et l'aperçu en un seul fichier
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const ici = f => new URL(f, import.meta.url);
const lire = f => readFileSync(ici(f), 'utf8');
const fiches = Object.fromEntries(['yam', 'color-words', '6-qui-prend', '7-wonders', 'aventuriers-du-rail', 'catan-duel', 'memoire-44', 'pandemie'].map(id => [id, JSON.parse(lire(`fiches/${id}.json`))]));
writeFileSync(ici('app/fiches.js'), `// Généré par construire.mjs\nexport const fiches = ${JSON.stringify(fiches)};\n`);

// La version du cache change dès qu'un fichier change
const fichiers = ['index.html', 'style.css', 'app.js', 'calcul.js', 'fiches.js', 'langues.js', 'perso.js', 'couleurs.js', 'recherche.js', 'avatars.js', 'animations.js', 'victoire.js', 'infobox.js', 'enligne.js', 'reglages.js', 'regles.js', 'catalogue.json', 'documents.js', 'liens-regles.json', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
const version = createHash('sha256').update(Buffer.concat(fichiers.map(f => readFileSync(ici(`app/${f}`))))).digest('hex').slice(0, 10);
writeFileSync(ici('app/sw.js'), `// Généré par construire.mjs : mise en cache pour l'usage hors ligne
const CACHE = 'ludokit-${version}';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...${JSON.stringify(fichiers)}].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n === 'lecteur-v1' || n.startsWith('ludokit-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request))));
`);

// Aperçu autonome : mêmes sources, sans manifeste ni service worker
const sansModules = f => lire(f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const corps = lire('app/index.html').match(/<main>[\s\S]*<\/main>/)[0];
const script = ['app/calcul.js', 'app/fiches.js', 'app/avatars.js', 'app/animations.js', 'app/victoire.js', 'app/langues.js', 'app/couleurs.js', 'app/recherche.js', 'app/infobox.js', 'app/enligne.js', 'app/reglages.js', 'app/perso.js', 'app/regles.js', 'app/documents.js', 'app/app.js'].map(sansModules).join('\n');
writeFileSync(ici('dist/apercu.html'), `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<title>LudoKit</title>
<meta name="claude:search" content="LudoKit : on choisit un jeu (Yam, Color Words, 6 qui prend) ou on ajoute le sien, on ajoute les joueurs, puis on glisse entre les règles, la feuille de score et les outils (dés, sablier, tirage du premier joueur, comptage des cartes). Bilingue français et anglais.">
<style>
${lire('app/style.css')}</style>
</head>
<body>
${corps}
<script type="module">
globalThis.LIGNES_CATALOGUE = ${lire('app/catalogue.json').replace(/</g, '\\u003c')};
${script}</script>
</body>
</html>
`);
