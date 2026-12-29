// Construit app/liens-regles.json : pour chaque nom de jeu, où trouver sa règle sur 1jour-1jeu.com (page du jeu)
// dans la banque de règles d’undecent.fr (PDF), et les pages de règle de regles-de-jeux.com et regledujeu.fr.
// Seules des adresses publiées sont reprises : ni les PDF ni les textes.
// À relancer de temps en temps : node outils/liens-regles.mjs
import { writeFileSync } from 'node:fs';

const SITE = 'https://www.1jour-1jeu.com/';
const lire = async adresse => {
  const r = await fetch(adresse, { headers: { 'User-Agent': 'client-generique/1.0' } });
  if (!r.ok) throw new Error(`${adresse} : ${r.status}`);
  return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
};

const pages = new Map();
for (const plan of (await lire(SITE + 'sitemap.xml')).filter(u => /\/sitemap_boardgame_\d+\.xml$/.test(u))) {
  for (const adresse of await lire(plan)) {
    const m = adresse.startsWith(SITE) && adresse.slice(SITE.length).match(/^([a-z-]+)\/(\d{4})-([a-z0-9-]+)$/);
    if (!m) continue;
    const [, categorie, annee, nom] = m;
    // Plusieurs éditions portent le même nom : la plus récente l'emporte
    if (!pages.has(nom) || pages.get(nom)[0] < annee) pages.set(nom, [annee, categorie]);
  }
}
if (pages.size < 3000) throw new Error(`Plan incomplet : ${pages.size} jeux`);
const banque = await fetch('https://undecent.fr/banque-rules/', { headers: { 'User-Agent': 'client-generique/1.0' } });
if (!banque.ok) throw new Error(`undecent.fr : ${banque.status}`);
const fichiers = new Map([...(await banque.text()).matchAll(/href="https:\/\/undecent\.fr\/n0c-storage\/rules\/(\w)\/([a-z0-9-]+)\.pdf"/g)].map(m => [m[2], m[1]]));
if (fichiers.size < 500) throw new Error(`Banque de règles incomplète : ${fichiers.size} jeux`);

// Pages de règle écrites : regles-de-jeux.com (« /regle-du-uno/ ») et regledujeu.fr (« /uno/ »)
const chemins = async (racine, plan) => (await lire(racine + plan)).filter(u => u.startsWith(racine)).map(u => u.slice(racine.length).replace(/\/$/, ''));
const sansArticle = nom => nom.replace(/^(le|la|les)-/, '');

const ecrites = new Map();
for (const chemin of await chemins('https://www.regles-de-jeux.com/', 'post-sitemap.xml')) {
  const m = chemin.match(/^regles?-(?:du-jeu-de-societe-|du-jeu-de-la-|du-jeu-de-|du-jeu-du-|du-jeu-|de-la-|de-l-|des-|de-|du-|d-)?([a-z0-9-]+)$/);
  if (m) ecrites.set(sansArticle(m[1]), chemin);
}
if (ecrites.size < 80) throw new Error(`regles-de-jeux.com : ${ecrites.size} jeux`);

const fiches = new Map();
// Les pages les moins profondes d'abord : elles l'emportent sur un homonyme rangé dans une rubrique
for (const chemin of (await chemins('https://www.regledujeu.fr/', 'page-sitemap.xml')).sort((a, b) => a.split('/').length - b.split('/').length)) {
  const nom = sansArticle(chemin.split('/').at(-1));
  if (/^[a-z0-9-]+$/.test(nom) && !['regle', 'triche', 'livres', 'ajouter-article'].includes(nom) && !fiches.has(nom)) fiches.set(nom, chemin);
}
if (fiches.size < 150) throw new Error(`regledujeu.fr : ${fiches.size} pages`);

const table = lignes => `{\n${[...lignes].sort().map(([nom, v]) => `${JSON.stringify(nom)}:${JSON.stringify(v)}`).join(',\n')}\n}`;
writeFileSync(new URL('../app/liens-regles.json', import.meta.url),
  `{"pages":${table([...pages].map(([nom, [annee, categorie]]) => [nom, `${categorie}/${annee}`]))},\n"pdf":${table(fichiers)},\n"rdj":${table(ecrites)},\n"rdjf":${table(fiches)}}\n`);
console.log(`1jour-1jeu : ${pages.size} jeux | undecent : ${fichiers.size} jeux | regles-de-jeux : ${ecrites.size} | regledujeu : ${fiches.size}`);
