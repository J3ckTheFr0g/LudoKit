// Produit les fiches de l'application, ses icônes, son cache hors ligne et l'aperçu en un seul fichier
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync, crc32 } from 'node:zlib';

const ici = f => new URL(f, import.meta.url);
const lire = f => readFileSync(ici(f), 'utf8');
const fiches = Object.fromEntries(['yam', 'color-words', '6-qui-prend'].map(id => [id, JSON.parse(lire(`fiches/${id}.json`))]));
writeFileSync(ici('app/fiches.js'), `// Généré par construire.mjs\nexport const fiches = ${JSON.stringify(fiches)};\n`);

// Icône : un dé à cinq points
function png(t) {
  const bloc = (type, data) => {
    const corps = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), c = Buffer.alloc(4);
    n.writeUInt32BE(data.length); c.writeUInt32BE(crc32(corps));
    return Buffer.concat([n, corps, c]);
  };
  const points = [[.3, .3], [.7, .3], [.5, .5], [.3, .7], [.7, .7]];
  const lignes = Buffer.alloc(t * (1 + t * 3));
  for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) {
    const blanc = points.some(([a, b]) => Math.hypot(x / t - a, y / t - b) < .075);
    lignes.set(blanc ? [255, 255, 255] : [35, 38, 92], y * (1 + t * 3) + 1 + x * 3);
  }
  const tete = Buffer.alloc(13);
  tete.writeUInt32BE(t, 0); tete.writeUInt32BE(t, 4); tete.set([8, 2], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', tete), bloc('IDAT', deflateSync(lignes)), bloc('IEND', Buffer.alloc(0))]);
}
for (const t of [192, 512]) writeFileSync(ici(`app/icone-${t}.png`), png(t));

// La version du cache change dès qu'un fichier change
const fichiers = ['index.html', 'style.css', 'app.js', 'calcul.js', 'fiches.js', 'langues.js', 'scan.js', 'chiffres.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png'];
const version = createHash('sha256').update(Buffer.concat(fichiers.map(f => readFileSync(ici(`app/${f}`))))).digest('hex').slice(0, 10);
writeFileSync(ici('app/sw.js'), `// Généré par construire.mjs : mise en cache pour l'usage hors ligne
const CACHE = 'ludokit-${version}';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', ...${JSON.stringify(fichiers)}].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ludokit-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Le lecteur de chiffres, volumineux, est mis de côté à sa première utilisation et survit aux mises à jour
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request).then(rep => {
  if (rep.ok && e.request.url.includes('/vendor/')) { const copie = rep.clone(); caches.open('lecteur-v1').then(c => c.put(e.request, copie)); }
  return rep;
}))));
`);

// Aperçu autonome : mêmes sources, sans manifeste ni service worker
const sansModules = f => lire(f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const corps = lire('app/index.html').match(/<main>[\s\S]*<\/main>/)[0];
const script = ['app/calcul.js', 'app/fiches.js', 'app/langues.js', 'app/chiffres.js', 'app/scan.js', 'app/app.js'].map(sansModules).join('\n');
writeFileSync(ici('dist/apercu.html'), `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>LudoKit</title>
<meta name="claude:search" content="LudoKit : on choisit un jeu (Yam, Color Words ou 6 qui prend), on ajoute les joueurs, puis on glisse entre les règles, la feuille de score et les outils (dés, sablier, tirage du premier joueur, comptage des cartes). Bilingue français et anglais.">
<style>
${lire('app/style.css')}</style>
</head>
<body>
${corps}
<script type="module">
${script}</script>
</body>
</html>
`);
