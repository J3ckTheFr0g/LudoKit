// Fusion des valeurs multi-sources et calcul des scores à partir d'une fiche
import { readFileSync, readdirSync } from 'node:fs';
import { entier, classer, lancer } from './app/calcul.js';
export { classer, lancer };

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
export const config = lire('./sources.json');
export const fiches = Object.fromEntries(readdirSync(new URL('./fiches/', import.meta.url))
  .filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), lire(`./fiches/${f}`)]));

// Retient la valeur la mieux notée ; +1 si un groupe indépendant la confirme
export function retenir({ type, candidats }) {
  const notes = candidats.map(c => {
    const s = config.sources[c.source];
    if (s?.notes[type] === undefined) throw new Error(`Source « ${c.source} » sans note pour « ${type} »`);
    return { ...c, note: s.notes[type], groupe: s.groupe };
  }).map((c, _, tous) => {
    const confirme = tous.some(o => o.groupe !== c.groupe && JSON.stringify(o.valeur) === JSON.stringify(c.valeur));
    return { ...c, note: Math.min(5, c.note + (confirme ? 1 : 0)) };
  }).sort((a, b) => b.note - a.note);
  const [r, ...reste] = notes;
  const statut = r.note >= config.seuil_arret ? 'fiable' : r.note >= config.seuil_a_verifier ? 'à confirmer' : 'à vérifier';
  const autres = reste.filter(c => JSON.stringify(c.valeur) !== JSON.stringify(r.valeur));
  return { valeur: r.valeur, source: r.source, note: r.note, statut, autres };
}

// Jeu coopératif : une seule défaite l'emporte sur la victoire
export function issueCooperative(fiche, coches) {
  if (fiche.score.defaites.some(d => coches.includes(d.id))) return 'défaite';
  return fiche.score.victoires.every(v => coches.includes(v.id)) ? 'victoire' : 'en cours';
}

// Jeu à donnes (Tarot) : rend les points de chaque joueur, de somme nulle
export function donne(fiche, d) {
  const { seuils, multiplicateurs, base, petit_au_bout, poignees } = fiche.score;
  const ecart = entier(d.points, 'points') - seuils[entier(d.bouts, 'bouts')];
  const mult = multiplicateurs[d.contrat];
  if (Number.isNaN(ecart) || mult === undefined) throw new Error('Contrat ou nombre de bouts invalide');
  if (!d.joueurs.includes(d.preneur)) throw new Error('Preneur inconnu');
  const signe = ecart >= 0 ? 1 : -1;
  const camp = { preneur: 1, defense: -1 }[d.petitAuBout] ?? 0;
  const unite = signe * ((base + Math.abs(ecart)) * mult + (poignees[d.poignee] ?? 0)) + camp * petit_au_bout * mult;
  const partenaire = d.joueurs.length === 5 && d.partenaire !== d.preneur ? d.partenaire : null;
  const defenseurs = d.joueurs.filter(j => j !== d.preneur && j !== partenaire);
  return Object.fromEntries(d.joueurs.map(j => [j,
    j === d.preneur ? unite * (defenseurs.length - (partenaire ? 1 : 0)) : j === partenaire ? unite : -unite]));
}
