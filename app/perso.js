// Fabrique la fiche d'un jeu ajouté par le joueur, au même format que les fiches fournies
export const PALETTE = ['#3a3f94', '#e8a33d', '#2f9e8f'];

const entre = (v, min, max, defaut) => Number.isInteger(Number(v)) && v !== '' && v !== null ? Math.min(max, Math.max(min, Number(v))) : defaut;
const meme = x => ({ fr: x, en: x });

export function creerFiche(id, v) {
  const nom = String(v.nom ?? '').trim().slice(0, 40);
  if (!nom) throw new Error('nom');
  const min = entre(v.min, 1, 20, 2), max = entre(v.max, min, 20, Math.max(min, 6));
  const victoire = v.victoire === 'min' ? 'min' : 'max';
  const categorie = (libelle, i) => ({ id: `c${i}`, libelle: meme(libelle), calcul: 'points', libre: true });
  let score;
  if (v.type === 'cooperatif') score = { mode: 'cooperatif' };
  else if (v.type !== 'categories') {
    const seuil = entre(v.seuil, 1, 100000, null), nbManches = entre(v.manches, 1, 50, null);
    score = { mode: 'competitif', victoire, manches: true, ...(nbManches ? { nbManches } : {}), ...(seuil ? { fin: { total_depasse: seuil } } : {}), categories: [categorie('Score', 0)] };
  } else {
    const lignes = String(v.categories ?? '').split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 30);
    score = { mode: 'competitif', victoire, categories: (lignes.length ? lignes : ['Score']).map(categorie) };
  }
  const accessoires = [];
  if (v.des) accessoires.push({ type: 'de', quantite: entre(v.nbDes, 1, 10, 2), faces: Array.from({ length: entre(v.faces, 2, 100, 6) }, (_, i) => i + 1) });
  if (v.sablier) accessoires.push({ type: 'sablier', secondes: entre(v.secondes, 5, 3600, 60) });
  if (v.premier) accessoires.push({ type: 'premier_joueur' });
  const couleurs = v.couleurs?.length === 3 && v.couleurs.every(c => /^#[0-9a-f]{6}$/i.test(c)) ? v.couleurs : PALETTE;
  const notes = String(v.notes ?? '').trim().slice(0, 4000);
  const resume = notes ? [{ titre: nom, texte: notes }] : [];
  // Les valeurs saisies sont gardées pour pouvoir rouvrir le formulaire
  return { format: 2, id, perso: true, affichage: meme(nom), joueurs: { min, max }, couleurs, score, accessoires, resume: meme(resume), saisie: { ...v, type: ['categories', 'cooperatif'].includes(v.type) ? v.type : 'manches', nom, min, max, couleurs } };
}

// Les jeux créés avec « un score par joueur » passent aux manches, le score saisi devenant la première
export function migrer(etat) {
  for (const [id, fiche] of Object.entries(etat.perso)) {
    if (fiche.saisie?.type !== 'total') continue;
    etat.perso[id] = creerFiche(id, fiche.saisie);
    for (const s of Object.values(etat.scores[id] ?? {}))
      if (Number.isInteger(s?.c0)) { s.m = [s.c0]; delete s.c0; }
  }
}
