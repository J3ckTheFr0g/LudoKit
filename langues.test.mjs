import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langues } from './app/langues.js';
import { fiches } from './moteur.mjs';

test('les langues ont les mêmes clés et les mêmes variables', () => {
  const variables = s => (s.match(/\{\w+\}/g) ?? []).sort();
  assert.deepEqual(Object.keys(langues.en).sort(), Object.keys(langues.fr).sort());
  for (const [cle, texte] of Object.entries(langues.fr)) assert.deepEqual(variables(langues.en[cle]), variables(texte), cle);
});
test('tous les libellés des fiches sont bilingues', () => {
  JSON.stringify(fiches, (cle, v) => {
    if (cle === 'libelle') assert.ok(v.fr && v.en, JSON.stringify(v));
    return v;
  });
});
