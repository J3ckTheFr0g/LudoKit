import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { liensRegle, garderDocument } from './app/documents.js';

const liens = JSON.parse(readFileSync(new URL('app/liens-regles.json', import.meta.url), 'utf8'));

test('les deux sources sont proposées, avec un repli', () => {
  assert.match(liensRegle(liens, ['6 qui prend !'])[0].url, /1jour-1jeu\.com\/jeu-de-cartes\/\d{4}-6-qui-prend$/);
  assert.equal(liensRegle(liens, ['Catan Duel']).at(-1).url, 'https://undecent.fr/n0c-storage/rules/c/catan-duel.pdf');
  assert.deepEqual(liensRegle(liens, ['Jeu vraiment inconnu']).map(l => l.cle), ['reglesDuSite', 'banqueUndecent']);
});
test('les pages de règle écrites complètent les PDF', () => {
  const adresses = nom => liensRegle(liens, [nom]).map(l => l.url);
  assert.ok(adresses('Uno').includes('https://www.regles-de-jeux.com/regle-du-uno/'));
  assert.ok(adresses('Uno').includes('https://www.regledujeu.fr/uno/'));
  assert.ok(adresses('Yam').includes('https://www.regles-de-jeux.com/regle-du-yams/'));
  assert.ok(adresses('Tarot').includes('https://www.regles-de-jeux.com/regle-du-tarot/'));
  assert.deepEqual(liensRegle(liens, ['constructor']).map(l => l.cle), ['reglesDuSite', 'banqueUndecent']);
});
test('seul un PDF de taille raisonnable est accepté', async () => {
  await assert.rejects(garderDocument('x', new Blob(['bonjour'])), /format/);
  await assert.rejects(garderDocument('x', { size: 1e9 }), /lourd/);
});
