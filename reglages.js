// Comment finit une partie, pour quelques jeux connus. Valeurs relevées dans les articles de Wikipédia cités
// (6 qui prend, fourni avec l'application, a sa propre fiche). `fin` : total qui met fin à la partie.
import { reduire } from './recherche.js';

export const CONNUS = [
  { noms: ['uno'], victoire: 'max', fin: 500, source: 'en.wikipedia.org/wiki/Uno_(card_game)' },
  { noms: ['skyjo'], victoire: 'min', fin: 100, source: 'fr.wikipedia.org/wiki/Skyjo' },
  { noms: ['flip 7'], victoire: 'max', fin: 200, source: 'fr.wikipedia.org/wiki/Flip_7' },
  { noms: ['splendor'], victoire: 'max', fin: 15, source: 'fr.wikipedia.org/wiki/Splendor_(jeu_de_société)' },
  { noms: ['catan', 'les colons de catane', 'the settlers of catan'], victoire: 'max', fin: 10, source: 'fr.wikipedia.org/wiki/Les_Colons_de_Catane' },
  { noms: ['mille bornes', '1000 bornes'], victoire: 'max', fin: 5000, source: 'en.wikipedia.org/wiki/Mille_Bornes' },
  { noms: ['sea salt paper'], victoire: 'max', finSelonJoueurs: { 2: 40, 3: 35, 4: 30 }, source: 'fr.wikipedia.org/wiki/Sea_Salt_%26_Paper' }
];

export const reglageConnu = nom => CONNUS.find(c => c.noms.includes(reduire(nom)));
