import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extraire, chercherRegles } from './app/regles.js';
import { reglageConnu } from './app/reglages.js';

const texte = 'Intro.\n== Histoire ==\nInventé en 1971.\n== Règles du jeu ==\n=== Cartes ===\n108 cartes.\n== Ventes ==\nBeaucoup.';
const reponses = pages => async adresse => {
  const u = new URL(adresse);
  return { ok: true, json: async () => ({ query: { pages: u.searchParams.get('prop') === 'extracts' ? [{ extract: texte }] : pages[u.host.slice(0, 2)] ?? [] } }) };
};
const page = title => ({ index: 1, title, revisions: [{ slots: { main: { content: '{{Infobox Jeu\n}}' } } }] });

test('seules les sections sur les règles sont gardées, sous-sections comprises', () => {
  assert.deepEqual(extraire(texte), [{ titre: 'Cartes', texte: '108 cartes.' }]);
});
test('l’article doit porter le nom du jeu ; à défaut, la langue suivante', async () => {
  const r = await chercherRegles('Uno', 'fr', reponses({ fr: [page('Uno Flip')], en: [page('Uno (card game)')] }));
  assert.deepEqual([r.langue, r.url], ['en', 'https://en.wikipedia.org/wiki/Uno_(card_game)']);
  assert.equal(await chercherRegles('Inconnu', 'fr', reponses({})), null);
});
test('jeux connus, sans tenir compte de la casse ni de la ponctuation', () => {
  assert.equal(reglageConnu('UNO').fin, 500);
  assert.equal(reglageConnu('Sea Salt & Paper').finSelonJoueurs[3], 35);
  assert.equal(reglageConnu('Jeu maison'), undefined);
});
