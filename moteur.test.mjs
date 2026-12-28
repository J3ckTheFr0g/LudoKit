import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fiches, retenir, classer, issueCooperative, donne, lancer } from './moteur.mjs';

test('tous les champs des fiches se résolvent', () => {
  assert.equal(Object.keys(fiches).length, 9);
  for (const f of Object.values(fiches)) for (const c of Object.values(f.champs)) assert.ok(retenir(c).note >= 1);
});
test('un désaccord est conservé', () => {
  const r = retenir(fiches['7-wonders'].champs.duree_min);
  assert.equal(r.autres.length, 1);
});
test('deux sources du même groupe ne donnent pas de bonus', () => {
  assert.equal(retenir(fiches['6-qui-prend'].champs.joueurs_max).note, 2);
});
test('une confirmation indépendante ajoute 1 point', () => {
  assert.equal(retenir({ type: 'theme', candidats: [{ source: 'bgg', valeur: 1 }, { source: 'wikipedia', valeur: 1 }] }).note, 5);
  assert.equal(retenir({ type: 'pratique', candidats: [{ source: 'bgg', valeur: 1 }, { source: 'wikipedia', valeur: 1 }] }).note, 5);
});
test('6 qui prend : le plus petit total gagne', () => {
  assert.equal(classer(fiches['6-qui-prend'], { A: { tetes: 12 }, B: { tetes: 5 } })[0].joueur, 'B');
});
test('7 Wonders : trésor, sciences et départage', () => {
  const zero = { militaire: 0, merveille: 0, civils: 0, commerce: 0, guildes: 0 };
  const [a, b] = classer(fiches['7-wonders'], {
    A: { ...zero, pieces: 8, compas: 2, rouage: 1, tablette: 1 },  // 2 + (4+1+1+7) = 15
    B: { ...zero, civils: 13, pieces: 6, compas: 0, rouage: 0, tablette: 0 } // 13 + 2 = 15
  });
  assert.deepEqual([a.joueur, a.total, b.total, a.gagnant, b.gagnant], ['A', 15, 15, true, false]);
});
test('Pandémie : victoire et défaite', () => {
  const remedes = ['bleu', 'jaune', 'noir', 'rouge'].map(c => `remede_${c}`);
  assert.equal(issueCooperative(fiches.pandemie, remedes), 'victoire');
  assert.equal(issueCooperative(fiches.pandemie, [...remedes, 'eclosions']), 'défaite');
  assert.equal(issueCooperative(fiches.pandemie, remedes.slice(1)), 'en cours');
});
const zeros = f => Object.fromEntries(f.score.categories.flatMap(c =>
  c.calcul === 'bareme' ? Object.keys(c.points).map(k => [`${c.id}_${k}`, 0]) : [[c.id, 0]]));
test('Aventuriers du rail : routes, billets ratés, chemin le plus long', () => {
  const f = fiches['aventuriers-du-rail'];
  const s = { ...zeros(f), routes_3: 2, routes_6: 1, billets_reussis: 20, billets_rates: 8, plus_long: 1, nb_billets_reussis: 2 };
  assert.equal(classer(f, { A: s })[0].total, 45); // 8 + 15 + 20 - 8 + 10
});
test('Yam : bonus à partir de 63', () => {
  const f = fiches.yam;
  const s = { ...zeros(f), as: 3, deux: 6, trois: 9, quatre: 12, cinq: 15, six: 18 };
  assert.equal(classer(f, { A: s })[0].total, 98);
  assert.equal(classer(f, { A: { ...s, as: 2 } })[0].total, 62);
});
test('Tarot : garde réussie à 4, puis petite chutée à 5 avec partenaire', () => {
  const quatre = donne(fiches.tarot, { joueurs: ['A', 'B', 'C', 'D'], preneur: 'A', contrat: 'garde', bouts: 2, points: 49 });
  assert.deepEqual(quatre, { A: 198, B: -66, C: -66, D: -66 }); // (25 + 8) × 2
  const cinq = donne(fiches.tarot, { joueurs: ['A', 'B', 'C', 'D', 'E'], preneur: 'A', partenaire: 'B', contrat: 'petite', bouts: 1, points: 46 });
  assert.deepEqual(cinq, { A: -60, B: -30, C: 30, D: 30, E: 30 }); // 25 + 5
});
test('les dés tirent le bon nombre de faces', () => {
  const des = fiches.yam.accessoires.find(x => x.type === 'de');
  const tirage = lancer(des);
  assert.equal(tirage.length, 5);
  assert.ok(tirage.every(v => des.faces.includes(v)));
});
test('6 qui prend : le paquet de 104 cartes compte 171 têtes de bœuf', async () => {
  const { tetesDeBoeuf } = await import('./app/calcul.js');
  assert.equal(Array.from({ length: 104 }, (_, i) => tetesDeBoeuf(i + 1)).reduce((a, b) => a + b), 171);
  assert.deepEqual([55, 11, 10, 5, 7].map(tetesDeBoeuf), [7, 5, 3, 2, 1]);
});
