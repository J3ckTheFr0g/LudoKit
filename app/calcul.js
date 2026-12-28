// Calculs purs, partagés entre le moteur (Node) et l'application (navigateur)
export const entier = (v, nom) => {
  if (!Number.isInteger(v)) throw new Error(`Saisie manquante ou non entière : ${nom}`);
  return v;
};

// Types de calcul déclaratifs : aucune formule n'est exécutée comme du code
export const calculs = {
  points: (c, s) => entier(s[c.id], c.id),
  quotient: (c, s) => Math.floor(entier(s[c.id], c.id) / c.diviseur),
  multiple: (c, s) => entier(s[c.id], c.id) * c.facteur,
  bareme: (c, s) => Object.entries(c.points).reduce((t, [cle, pts]) => t + entier(s[`${c.id}_${cle}`], `${c.id}_${cle}`) * pts, 0),
  bonus_seuil: (c, s) => c.sur.reduce((t, x) => t + entier(s[x], x), 0) >= c.seuil ? c.bonus : 0,
  series: (c, s) => {
    const n = c.symboles.map(x => entier(s[x], x));
    return n.reduce((t, v) => t + v * v, 0) + c.bonus_serie * Math.min(...n);
  }
};

// Jeu compétitif : saisies = { nomDuJoueur: { categorie: valeur } }
export function classer(fiche, saisies) {
  const { categories, victoire, departage } = fiche.score;
  const sens = victoire === 'min' ? 1 : -1;
  const lignes = Object.entries(saisies).map(([joueur, s]) => ({
    joueur, total: categories.reduce((t, c) => t + calculs[c.calcul](c, s), 0),
    departage: departage ? entier(s[departage], departage) : 0
  })).sort((a, b) => sens * (a.total - b.total) || b.departage - a.departage);
  return lignes.map(l => ({ ...l, gagnant: l.total === lignes[0].total && l.departage === lignes[0].departage }));
}

// Tirage sans biais d'un entier dans [0, n[
export function auHasard(n) {
  const limite = Math.floor(2 ** 32 / n) * n;
  const t = new Uint32Array(1);
  do crypto.getRandomValues(t); while (t[0] >= limite);
  return t[0] % n;
}

// Accessoire « dé » : tire les faces au hasard
export const lancer = (acc, hasard = auHasard) => Array.from({ length: acc.quantite }, () => acc.faces[hasard(acc.faces.length)]);
