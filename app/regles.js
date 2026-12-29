// Règles d'un jeu ajouté par le joueur : les passages utiles de son article Wikipédia (CC BY-SA 4.0), source affichée
import { api, SUITE } from './enligne.js';
import { reduire } from './recherche.js';

const UTILE = /r[èe]gle|d[ée]roulement|d[ée]but de|but du jeu|principe|objectif|syst[èe]me de jeu|comment jouer|mise en place|fin de (la )?partie|d[ée]compte|score|points|rules|gameplay|game ?play|how to play|objective|setup|scoring|spielregel|spielweise|spielablauf|spielziel|spielvorbereitung|regeln|wertung|spielende/i;

// Garde les sections dont le titre, ou celui d'une section parente, parle des règles
export function extraire(texte, limite = 12000) {
  const sections = [], chemin = [];
  let courante = null, reste = limite;
  for (const ligne of String(texte).split('\n')) {
    const titre = ligne.match(/^(=+)\s*(.+?)\s*=+$/);
    if (titre) {
      chemin.length = titre[1].length - 2;
      chemin.push(titre[2]);
      courante = chemin.some(t => t && UTILE.test(t)) ? { titre: titre[2], texte: '' } : null;
      if (courante) sections.push(courante);
    } else if (courante && ligne.trim() && reste > 0) {
      courante.texte += (courante.texte ? '\n' : '') + ligne.trim().slice(0, reste);
      reste -= ligne.length;
    }
  }
  return sections.filter(s => s.texte);
}

async function article(nom, langue, lire) {
  const j = await api(`${langue}.wikipedia.org`, { action: 'query', generator: 'search', gsrsearch: `${nom} ${SUITE[langue]}`, gsrlimit: '6', prop: 'revisions', rvprop: 'content', rvslots: 'main', rvsection: '0' }, lire);
  const voulu = reduire(nom);
  // Le titre doit être le nom du jeu, et la page porter un encadré de jeu
  const page = (j.query?.pages ?? []).sort((a, b) => a.index - b.index).find(p => reduire(p.title.replace(/\s*\([^)]*\)$/, '')) === voulu
    && /\{\{\s*Infobox[ _]+(game|card game|board game|jeu(?![ _]+vid)|spiel)/i.test(p.revisions?.[0].slots.main.content ?? ''));
  if (!page) return null;
  const plein = await api(`${langue}.wikipedia.org`, { action: 'query', prop: 'extracts', explaintext: '1', titles: page.title }, lire);
  const sections = extraire(plein.query?.pages?.[0]?.extract ?? '');
  return sections.length ? { langue, titre: page.title, url: `https://${langue}.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`, sections } : null;
}

// La langue de l'écran d'abord, puis les autres ; null si aucun article ne décrit les règles
export async function chercherRegles(nom, langue = 'fr', lire = fetch) {
  let pannes = 0;
  const langues = [...new Set([langue, 'fr', 'en', 'de'])];
  for (const l of langues) {
    try { const trouve = await article(nom, l, lire); if (trouve) return trouve; }
    catch { pannes++; }
  }
  if (pannes === langues.length) throw new Error('Wikipédia ne répond pas');
  return null;
}
