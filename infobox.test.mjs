import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireInfobox, marques, accorder, COOPERATIF, DES } from './outils/infobox.mjs';

test('encadré français', () => {
  assert.deepEqual(lireInfobox('{{Infobox Jeu\n|joueurs mini=2  |joueurs maxi=5\n|âge mini=8\n|durée=env. 45 minutes\n}}'), { min: 2, max: 5, duree: 45, age: 8 });
});
test('encadré allemand', () => {
  assert.deepEqual(lireInfobox('{{Infobox Spiel\n| Mitspieler = 3 bis 4\n| Dauer = 15 bis 45 Minuten\n| Alter = ab 10 Jahren\n}}'), { min: 3, max: 4, duree: 45, age: 10 });
});
test('encadré anglais avec liste, extensions et heures', () => {
  assert.deepEqual(lireInfobox('{{Infobox game\n| players = {{ubl|2–4|(5 with \'\'On the Brink\'\')}}\n| setup_time = 10 min\n| playing_time = 1–2 hours\n| ages = 8+<ref>x 99</ref>\n}}'), { min: 2, max: 4, duree: 120, age: 8 });
});
test('« 2+ » ne donne pas de maximum, un champ vide ne donne rien', () => {
  assert.deepEqual(lireInfobox('{{Infobox game\n| players = 2+\n| playing_time =\n| ages =\n}}'), { min: 2 });
  assert.deepEqual(lireInfobox('Aucun encadré, 4 joueurs.'), {});
});
test('catégories et accord entre sources', () => {
  assert.equal(marques(['Category:Cooperative board games']), COOPERATIF);
  assert.equal(marques(['Category:Sequence dice games']), DES);
  assert.equal(accorder([4, 5, 5]), 5);
  assert.equal(accorder([undefined, 4, 5]), 4);
});
