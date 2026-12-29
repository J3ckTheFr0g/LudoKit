// Aide à la saisie : cherche un nom de jeu dans le catalogue, sans tenir compte des accents ni de la ponctuation
export const reduire = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Chaque ligne du catalogue : [nom fr, nom en (0 si identique), min, max, année], les jeux les plus connus d'abord
export const preparer = lignes => lignes.map(([fr, en, min, max, an]) => ({ fr, en: en || fr, min, max, an, cles: (en ? [fr, en] : [fr]).map(reduire) }));

export function chercher(catalogue, saisie, langue = 'fr', nombre = 8) {
  const q = reduire(saisie);
  if (q.length < 2) return [];
  // Rang : nom exact, début du nom, début d'un mot, n'importe où
  const rang = c => c === q ? 0 : c.startsWith(q) ? 1 : c.includes(' ' + q) ? 2 : c.includes(q) ? 3 : 4;
  return catalogue.map(j => [Math.min(...j.cles.map(rang)), j]).filter(([r]) => r < 4)
    .sort((a, b) => a[0] - b[0]).slice(0, nombre)
    .map(([, j]) => ({ nom: j[langue] ?? j.fr, min: j.min, max: j.max, an: j.an }));
}
