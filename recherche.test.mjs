import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preparer, chercher } from './app/recherche.js';

const catalogue = preparer(JSON.parse(readFileSync(new URL('app/catalogue.json', import.meta.url), 'utf8')));

test('le début du nom suffit, le jeu le plus connu arrive en tête', () => {
  assert.deepEqual(chercher(catalogue, 'azu')[0], { nom: 'Azul', min: 2, max: 4, an: 2017, duree: 45, age: 8, cooperatif: false, des: false });
  assert.equal(chercher(catalogue, 'pandemic')[0].cooperatif, true);
});
test('accents, majuscules et ponctuation sont ignorés', () => {
  assert.equal(chercher(catalogue, 'sea salt paper')[0].nom, 'Sea Salt & Paper');
  assert.equal(chercher(catalogue, 'MILLE-BORNES')[0].nom, 'Mille Bornes');
});
test('rien avant deux lettres, et huit propositions au plus', () => {
  assert.equal(chercher(catalogue, 'a').length, 0);
  assert.equal(chercher(catalogue, 'de').length, 8);
});
test('le nom suit la langue', () => {
  const petit = preparer([['Les Aventuriers du rail', 'Ticket to Ride', 2, 5, 2004]]);
  assert.equal(chercher(petit, 'ticket', 'fr')[0].nom, 'Les Aventuriers du rail');
  assert.equal(chercher(petit, 'aventur', 'en')[0].nom, 'Ticket to Ride');
});
