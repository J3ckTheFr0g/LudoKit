import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerFiche, PALETTE } from './app/perso.js';
import { classer } from './app/calcul.js';

const base = { nom: 'Skyjo', min: '2', max: '8', type: 'manches', victoire: 'min', seuil: '100', premier: true };

test('un jeu à manches garde son seuil et son sens de victoire', () => {
  const f = creerFiche('p-1', base);
  assert.deepEqual([f.score.manches, f.score.fin.total_depasse, f.score.victoire, f.joueurs.max], [true, 100, 'min', 8]);
});
test('les catégories saisies se calculent, négatifs compris', () => {
  const f = creerFiche('p-2', { nom: 'X', type: 'categories', categories: ' Routes \n\nMalus', victoire: 'max' });
  assert.deepEqual(f.score.categories.map(c => c.libelle.fr), ['Routes', 'Malus']);
  assert.equal(classer(f, { a: { c0: 10, c1: -3 } })[0].total, 7);
});
test('les valeurs absentes ou hors bornes sont corrigées', () => {
  const f = creerFiche('p-3', { nom: 'Y', min: '5', max: '2', des: true, nbDes: '99', faces: '', couleurs: ['rouge'] });
  assert.deepEqual([f.joueurs, f.accessoires[0].quantite, f.accessoires[0].faces.length, f.couleurs], [{ min: 5, max: 5 }, 10, 6, PALETTE]);
  assert.throws(() => creerFiche('p-4', { nom: '  ' }));
});
