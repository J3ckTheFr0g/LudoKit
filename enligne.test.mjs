import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chercherEnLigne } from './app/enligne.js';

// Fausses réponses des sources : aucun accès au réseau pendant les tests
const fausses = ({ entites = {}, pages = {}, panne = [] }) => async adresse => {
  const u = new URL(adresse), q = u.searchParams;
  if (panne.some(p => u.host.startsWith(p))) throw new Error('panne');
  const rep = q.get('action') === 'wbsearchentities' ? { search: Object.keys(entites).map(id => ({ id })) }
    : q.get('action') === 'wbgetentities' ? { entities: entites }
    : { query: { pages: pages[u.host.slice(0, 2)] ?? [] } };
  return { ok: true, json: async () => rep };
};
const valeur = value => [{ mainsnak: { datavalue: { value } } }];
const page = (title, texte, categories = []) => ({ index: 1, title, categories: categories.map(c => ({ title: c })), revisions: [{ slots: { main: { content: texte } } }] });
const entites = {
  Q1: { labels: { fr: { value: 'Zébulon' } }, claims: { P31: valeur({ id: 'Q131436' }), P1872: valeur({ amount: '+2' }) } },
  Q2: { labels: { fr: { value: 'Zébulon' } }, claims: { P31: valeur({ id: 'Q515' }) } }
};

test('Wikidata écarte ce qui n’est pas un jeu, Wikipédia complète', async () => {
  const pages = { fr: [page('Zébulon (jeu)', '{{Infobox Jeu\n|joueurs maxi=5\n|durée=30 min\n}}', ['Catégorie:Jeu de société coopératif'])] };
  assert.deepEqual(await chercherEnLigne('zebulon', 'fr', fausses({ entites, pages })),
    [{ nom: 'Zébulon', min: 2, max: 5, an: 0, duree: 30, age: 0, cooperatif: true, des: false }]);
});
test('jeux vidéo, pages sans encadré et autres noms sont écartés', async () => {
  const pages = { fr: [page('Zébulon', '{{Infobox Jeu vidéo\n}}'), page('Zébulon le film', 'Un film.'), page('Autre chose', '{{Infobox Jeu\n}}')] };
  assert.deepEqual(await chercherEnLigne('zebulon', 'fr', fausses({ pages })), []);
});
test('une source en panne n’arrête pas les autres ; toutes en panne, erreur', async () => {
  assert.equal((await chercherEnLigne('zebulon', 'fr', fausses({ entites, panne: ['fr', 'en', 'de'] }))).length, 1);
  await assert.rejects(chercherEnLigne('zebulon', 'fr', fausses({ panne: ['www', 'fr', 'en', 'de'] })));
});
