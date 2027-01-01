// Écrit les trois fiches d'essai à partir des valeurs relevées le 28/12/2026
import { readFileSync, writeFileSync } from 'node:fs';
const traductions = JSON.parse(readFileSync(new URL('./traductions.json', import.meta.url), 'utf8'));
// Chaque libellé est écrit en français puis traduit ; une traduction manquante arrête la génération
const bilingue = (cle, v) => {
  if (cle !== 'libelle') return v;
  if (!traductions[v]) throw new Error(`Traduction anglaise absente : ${v}`);
  return { fr: v, en: traductions[v] };
};
const date = '2026-12-28';
const wd = (valeur, ref) => ({ source: 'wikidata', valeur, ref, date });
const wp = (valeur, ref) => ({ source: 'wikipedia', valeur, ref, date });
const champ = (type, ...candidats) => ({ type, candidats: candidats.filter(c => c.valeur !== null) });
const resumes = JSON.parse(readFileSync(new URL('./regles.json', import.meta.url), 'utf8'));
const couleurs = JSON.parse(readFileSync(new URL('./couleurs.json', import.meta.url), 'utf8'));
const ecrire = (id, f) => writeFileSync(new URL(`./fiches/${id}.json`, import.meta.url), JSON.stringify({ format: 2, id, ...f, resume: resumes[id] ?? { fr: [], en: [] }, couleurs: couleurs[id] }, bilingue, 2) + '\n');
const points = (id, libelle) => ({ id, libelle, calcul: 'points' });
const base = [{ type: 'premier_joueur' }, { type: 'feuille_score' }];
const W = 'https://www.wikidata.org/wiki/', P = 'https://fr.wikipedia.org/w/index.php?oldid=';

let q = W + 'Q258972', a = P + '233155114';
ecrire('6-qui-prend', {
  affichage: { fr: '6 qui prend !', en: '6 nimmt!' },
  joueurs: { min: 2, max: 10 },
  identifiants: { wikidata: 'Q258972', bgg: 432 },
  champs: {
    nom: champ('identite', wd('6 qui prend !', q), wp('6 qui prend !', a)),
    joueurs_min: champ('pratique', wd(2, q), wp(2, a)),
    joueurs_max: champ('pratique', wd(10, q), wp(10, a)),
    duree_min: champ('pratique', wp(45, a)),
    age_min: champ('pratique', wp(10, a)),
    themes: champ('theme', wp(['bœuf'], a)),
    mecaniques: champ('theme', wp(['choix simultané'], a))
  },
  regles: { source: 'wikipedia', ref: a },
  score: { mode: 'competitif', victoire: 'min', manches: true, fin: { total_depasse: 66 },
    categories: [points('tetes', 'Têtes de bœuf ramassées')] },
  succes: [
    { id: 'manche_vierge', libelle: 'Manche sans une tête', categorie: 'tetes', egal: 0 }
  ],
  accessoires: [{ type: 'compte_cartes', max: 104 }, { type: 'feuille_score' }]
});

q = W + 'Q17276'; a = P + '235332001';
ecrire('7-wonders', {
  affichage: { fr: "7 Wonders", en: "7 Wonders" }, joueurs: { min: 2, max: 7 },
  identifiants: { wikidata: 'Q17276', bgg: 68448 },
  champs: {
    nom: champ('identite', wd('7 Wonders', q), wp('7 Wonders', a)),
    joueurs_min: champ('pratique', wd(2, q), wp(2, a)),
    joueurs_max: champ('pratique', wd(7, q), wp(7, a)),
    duree_min: champ('pratique', wd(30, q), wp(40, a)),
    age_min: champ('pratique', wd(10, q), wp(10, a)),
    themes: champ('theme', wp(['civilisation'], a)),
    mecaniques: champ('theme', wp(['développement', 'cartes'], a))
  },
  regles: { source: 'ia', ref: null },
  score: { mode: 'competitif', victoire: 'max', departage: 'pieces', categories: [
    points('militaire', 'Conflits militaires'),
    { id: 'pieces', libelle: 'Trésor (pièces)', calcul: 'quotient', diviseur: 3 },
    points('merveille', 'Merveille'),
    points('civils', 'Bâtiments civils'),
    { id: 'science', libelle: 'Sciences', calcul: 'series', symboles: ['compas', 'rouage', 'tablette'], bonus_serie: 7 },
    points('commerce', 'Bâtiments commerciaux'),
    points('guildes', 'Guildes')
  ] },
  succes: [
    { id: 'savant', libelle: 'Trois symboles scientifiques différents', tous_au_moins_un: ['compas', 'rouage', 'tablette'] }
  ],
  accessoires: base
});

q = W + 'Q531592'; a = P + '242264213';
ecrire('pandemie', {
  affichage: { fr: "Pandémie", en: "Pandemic" }, joueurs: { min: 2, max: 4 },
  identifiants: { wikidata: 'Q531592', bgg: 30549 },
  champs: {
    nom: champ('identite', wd('Pandémie', q), wp('Pandémic', a)),
    joueurs_min: champ('pratique', wd(2, q), wp(2, a)),
    joueurs_max: champ('pratique', wd(4, q), wp(4, a)),
    duree_min: champ('pratique', wp(45, a)),
    age_min: champ('pratique', wd(8, q), wp(10, a)),
    themes: champ('theme', wp(['santé'], a)),
    mecaniques: champ('theme', wp(['coopératif'], a))
  },
  regles: { source: 'ia', ref: null },
  score: { mode: 'cooperatif',
    difficultes: [{ id: 'initiation', epidemies: 4 }, { id: 'normal', epidemies: 5 }, { id: 'heroique', epidemies: 6 }],
    victoires: ['bleu', 'jaune', 'noir', 'rouge'].map(c => ({ id: `remede_${c}`, libelle: `Remède ${c} trouvé` })),
    defaites: [
      { id: 'eclosions', libelle: '8e éclosion' },
      { id: 'cubes', libelle: "Plus de cubes d'une couleur" },
      { id: 'cartes', libelle: 'Pioche Joueur épuisée' }
    ] },
  succes: [
    { id: 'heros', libelle: 'Victoire en difficulté héroïque', victoire_en: 'heroique' }
  ],
  accessoires: [...base.slice(0, 1), { type: 'compteur', libelle: 'Éclosions', max: 8 }, { type: 'feuille_cooperative' }]
});

// Second lot
const web = (valeur, ref) => ({ source: 'web', valeur, ref, date });
const ia = valeur => ({ source: 'ia', valeur, ref: null, date });
const pts = (...l) => l.map(([id, libelle]) => points(id, libelle));
const memoire = { source: 'ia', ref: null };
const de = (quantite, faces, libelle) => ({ type: 'de', libelle, quantite, faces });
const d6 = [1, 2, 3, 4, 5, 6];
// Valeurs possibles d'une case de Yam
const valeursYam = id => {
  const haut = ['as', 'deux', 'trois', 'quatre', 'cinq', 'six'].indexOf(id) + 1;
  if (haut) return [0, 1, 2, 3, 4, 5].map(n => n * haut);
  const fixe = { full: 25, petite_suite: 30, grande_suite: 40, yam: 50 }[id];
  return fixe ? [0, fixe] : [0, ...Array.from({ length: 26 }, (_, i) => i + 5)];
};

q = W + 'Q753747'; a = P + '241361525';
ecrire('memoire-44', {
  affichage: { fr: "Mémoire 44", en: "Memoir '44" }, joueurs: { min: 2, max: 2 },
  identifiants: { wikidata: 'Q753747', bgg: 10630 },
  champs: { nom: champ('identite', wd('Mémoire 44', q), wp('Mémoire 44', a)), joueurs_min: champ('pratique', wd(2, q)),
    joueurs_max: champ('pratique', wd(2, q)), duree_min: champ('pratique', wd(30, q)), age_min: champ('pratique', wd(8, q)) },
  regles: memoire,
  score: { mode: 'competitif', victoire: 'max', categories: pts(['aller', 'Médailles, match aller'], ['retour', 'Médailles, match retour']),
    fin: { objectif: 'médailles fixées par le scénario' } },
  succes: [],
  accessoires: [de(4, ['infanterie', 'infanterie', 'blindé', 'grenade', 'étoile', 'drapeau'], 'Dés de combat (nombre variable)'), { type: 'feuille_score' }]
});

q = W + 'Q228308'; a = P + '241916865';
ecrire('aventuriers-du-rail', {
  affichage: { fr: "Les Aventuriers du Rail", en: "Ticket to Ride" }, joueurs: { min: 2, max: 5 },
  identifiants: { wikidata: 'Q228308', bgg: 9209 }, edition: 'jeu de base (États-Unis)',
  champs: { nom: champ('identite', wd('Les Aventuriers du Rail', q), wp('Les Aventuriers du Rail', a)),
    joueurs_min: champ('pratique', wd(2, q), wp(2, a)), joueurs_max: champ('pratique', wd(5, q), wp(5, a)),
    duree_min: champ('pratique', wd(30, q), wp(45, a)), age_min: champ('pratique', wd(8, q), wp(8, a)),
    themes: champ('theme', wp(['chemin de fer', 'États-Unis'], a)) },
  regles: memoire,
  score: { mode: 'competitif', victoire: 'max', departage: 'nb_billets_reussis', categories: [
    { id: 'routes', libelle: 'Routes par longueur', calcul: 'bareme', points: { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 } },
    points('billets_reussis', 'Total des billets réussis'),
    { id: 'billets_rates', libelle: 'Total des billets ratés', calcul: 'multiple', facteur: -1 },
    { id: 'plus_long', libelle: 'Chemin le plus long (1 si obtenu)', calcul: 'multiple', facteur: 10 }] },
  succes: [], accessoires: base
});

q = W + 'Q696920'; a = P + '239873662';
const haut = ['as', 'deux', 'trois', 'quatre', 'cinq', 'six'];
ecrire('yam', {
  joueurs: { min: 1, max: 6 },
  affichage: { fr: 'Yam', en: 'Yacht dice' },
  identifiants: { wikidata: 'Q696920', bgg: 2243 }, edition: 'barème Yahtzee, des variantes existent',
  champs: { nom: champ('identite', wd('Yahtzee', q), wp('Yahtzee', a)), joueurs_min: champ('pratique', wd(2, q), wp(2, a)),
    duree_min: champ('pratique', wp(15, a)), age_min: champ('pratique', wp(5, a)), mecaniques: champ('theme', wp(['combinaison', 'hasard'], a)) },
  regles: memoire,
  score: { mode: 'competitif', victoire: 'max', categories: [
    ...pts(...haut.map(c => [c, `Total des ${c}`])),
    { id: 'bonus', libelle: 'Bonus', calcul: 'bonus_seuil', sur: haut, seuil: 63, bonus: 35 },
    ...pts(['brelan', 'Brelan'], ['carre', 'Carré'], ['full', 'Full (25)'], ['petite_suite', 'Petite suite (30)'], ['grande_suite', 'Grande suite (40)'], ['yam', "Yam's (50)"], ['chance', 'Chance'])].map(c => c.calcul === 'points' ? { ...c, valeurs: valeursYam(c.id) } : c) },
  succes: [{ id: 'yam', libelle: "Réussir un Yam's", categorie: 'yam', egal: 50 }],
  accessoires: [{ ...de(5, d6, 'Dés'), lancers: 3 }, ...base]
});

q = W + 'Q194468'; a = P + '241606769';
ecrire('tarot', {
  identifiants: { wikidata: 'Q194468', bgg: 4505 },
  champs: { nom: champ('identite', wd('tarot', q), wp('Tarot français', a)),
    joueurs_min: champ('pratique', wd(3, q), wp(3, a)), joueurs_max: champ('pratique', wd(5, q), wp(5, a)),
    age_min: champ('pratique', wp(12, a)), mecaniques: champ('theme', wp(['levées', 'équipes'], a)) },
  regles: memoire,
  score: { mode: 'donne', seuils: [56, 51, 41, 36], base: 25, multiplicateurs: { petite: 1, garde: 2, garde_sans: 4, garde_contre: 6 },
    petit_au_bout: 10, poignees: { simple: 20, double: 30, triple: 40 }, non_gere: ['chelem', 'demi-points'] },
  succes: [], accessoires: base
});

ecrire('catan-duel', {
  affichage: { fr: "Catane – Le Duel", en: "Rivals for Catan" }, joueurs: { min: 2, max: 2 },
  identifiants: {}, edition: 'Catane – Le Duel (2010), à distinguer du jeu de cartes de 1996',
  champs: { nom: champ('identite', ia('Catane – Le Duel')), joueurs_min: champ('pratique', ia(2)), joueurs_max: champ('pratique', ia(2)) },
  regles: memoire,
  score: { mode: 'competitif', victoire: 'max', fin: { points_pour_gagner: 12, partie_initiation: 7 }, categories: [
    points('colonies', 'Colonies'), { id: 'villes', libelle: 'Nombre de villes', calcul: 'multiple', facteur: 2 },
    ...pts(['cartes', 'Points des cartes'], ['commerce', 'Avantage commercial (0 ou 1)'], ['force', 'Avantage de force (0 ou 1)'])] },
  succes: [], accessoires: [de(1, d6, 'Dé de production'), ...base]
});

const ludum = 'https://www.ludum.fr/jeux-d-ambiance-en-famille/color-words-9529';
const rdj = 'https://www.regles-du-jeu.net/regles-de-color-words/';
ecrire('color-words', {
  joueurs: { min: 1, max: 6 },
  affichage: { fr: 'Color Words', en: 'Color Words' },
  identifiants: {}, edition: 'Bankiiiz, 2025',
  champs: { nom: champ('identite', web('Color Words', rdj)), joueurs_min: champ('pratique', web(1, rdj)), joueurs_max: champ('pratique', web(6, rdj)),
    duree_min: champ('pratique', web(20, rdj)), age_min: champ('pratique', web(8, rdj), web(10, ludum)) },
  regles: { source: 'web', ref: rdj },
  score: { mode: 'competitif', victoire: 'max', categories: [
    ...pts(...[1, 2, 3, 4, 5, 6].map(n => [`manche_${n}`, `Manche ${n}`])),
    { id: 'cases', libelle: 'Grille A : moins de cases vides (1 si oui)', calcul: 'multiple', facteur: 5 },
    { id: 'etoiles', libelle: 'Grille B : étoiles entourées', calcul: 'multiple', facteur: 2 }] },
  succes: [],
  accessoires: [{ type: 'sablier', secondes: 90 }, { type: 'feuille_score' }]
});
