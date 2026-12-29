// Recherche en direct, pour un jeu que le catalogue ne connaît pas : Wikidata d'abord, puis les Wikipédia
import { lireInfobox, marques, accorder, COOPERATIF, DES } from './infobox.js';
import { reduire } from './recherche.js';

// Jeu de société, de cartes, de dés, de tuiles…
const CLASSES = ['Q131436', 'Q142714', 'Q532716', 'Q1272194', 'Q788553'];
export const SUITE = { fr: 'jeu', en: 'game', de: 'Spiel' };

export async function api(hote, parametres, lire) {
  const r = await lire(`https://${hote}/w/api.php?${new URLSearchParams({ ...parametres, format: 'json', formatversion: '2', origin: '*' })}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${hote} : ${r.status}`);
  const j = await r.json();
  if (j.error) throw new Error(`${hote} : ${j.error.code}`);
  return j;
}

const valeurs = (entite, p) => (entite.claims?.[p] ?? []).map(c => c.mainsnak.datavalue?.value).filter(x => x !== undefined);
const nombre = (entite, p) => { const v = valeurs(entite, p)[0]; return v ? Number(v.amount) : undefined; };

async function wikidata(saisie, langue, lire) {
  const trouves = (await api('www.wikidata.org', { action: 'wbsearchentities', search: saisie, language: langue, uselang: langue, type: 'item', limit: '12' }, lire)).search ?? [];
  if (!trouves.length) return [];
  const { entities } = await api('www.wikidata.org', { action: 'wbgetentities', ids: trouves.map(x => x.id).join('|'), props: 'claims|labels' }, lire);
  // La recherche mêle villes et films : on ne garde que les jeux
  return trouves.map(x => entities[x.id]).filter(e => e && (valeurs(e, 'P2339').length || valeurs(e, 'P31').some(v => CLASSES.includes(v.id)))).map(e => {
    const duree = valeurs(e, 'P2047')[0], unite = duree?.unit.split('/').pop();
    return { nom: (e.labels[langue] ?? e.labels.en ?? e.labels.mul ?? Object.values(e.labels)[0])?.value,
      an: Number(valeurs(e, 'P577')[0]?.time.slice(1, 5)) || undefined,
      min: nombre(e, 'P1872'), max: nombre(e, 'P1873'), age: nombre(e, 'P2899'),
      duree: unite === 'Q7727' ? Number(duree.amount) : unite === 'Q25235' ? Number(duree.amount) * 60 : undefined, marques: 0 };
  }).filter(j => j.nom);
}

async function wikipedia(saisie, langue, lire) {
  const j = await api(`${langue}.wikipedia.org`, { action: 'query', generator: 'search', gsrsearch: `${saisie} ${SUITE[langue]}`, gsrlimit: '6',
    prop: 'revisions|categories', rvprop: 'content', rvslots: 'main', rvsection: '0', cllimit: 'max' }, lire);
  const mots = reduire(saisie).split(' ');
  return (j.query?.pages ?? []).sort((a, b) => a.index - b.index).map(p => {
    const texte = p.revisions?.[0].slots.main.content ?? '', nom = p.title.replace(/\s*\([^)]*\)$/, '');
    // Une page n'est retenue que si elle porte un encadré de jeu et le nom cherché
    if (!/\{\{\s*Infobox[ _]+(game|card game|board game|jeu(?![ _]+vid)|spiel)/i.test(texte) || !mots.every(m => reduire(nom).includes(m))) return null;
    return { nom, ...lireInfobox(texte), marques: marques((p.categories ?? []).map(c => c.title)) };
  }).filter(Boolean);
}

export async function chercherEnLigne(saisie, langue = 'fr', lire = fetch) {
  // L'ordre des réponses est celui de la fiabilité ; la langue de l'écran passe en tête des Wikipédia
  const reponses = await Promise.allSettled([wikidata(saisie, langue, lire), ...[...new Set([langue, 'fr', 'en', 'de'])].map(l => wikipedia(saisie, l, lire))]);
  if (reponses.every(r => r.status === 'rejected')) throw new Error('aucune source ne répond');
  const jeux = new Map();
  for (const r of reponses) for (const j of r.value ?? []) {
    const cle = reduire(j.nom);
    jeux.set(cle, [...(jeux.get(cle) ?? []), j]);
  }
  return [...jeux.values()].slice(0, 8).map(vus => {
    const [min, max, duree, age, an] = ['min', 'max', 'duree', 'age', 'an'].map(c => accorder(vus.map(v => v[c])) ?? 0);
    const m = vus.reduce((s, v) => s | v.marques, 0);
    return { nom: vus[0].nom, min, max: max >= min ? max : 0, an, duree, age, cooperatif: !!(m & COOPERATIF), des: !!(m & DES) };
  });
}
