import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retenir, inclinaison } from './app/chiffres.js';

const vu = (n, confiance, h, angle = 0) => ({ n, confiance, h, angle });

test('un nombre à plusieurs chiffres suffit à partir de 75 de confiance', () => {
  assert.deepEqual(retenir([vu(40, 82, 49), vu(21, 74, 49), vu(105, 99, 49)]), [40]);
});
test('un chiffre seul doit être vu deux fois, dont une à l’endroit', () => {
  const coins = [vu(12, 90, 49), vu(21, 90, 50)];
  // Cas relevé sur une vraie photo : la moitié visible d'un 22 retourné se lit « 2 »
  assert.deepEqual(retenir([...coins, vu(2, 88, 53, Math.PI), vu(2, 88, 49, Math.PI)]), [12, 21]);
  assert.deepEqual(retenir([...coins, vu(9, 94, 47), vu(9, 95, 47)]), [9, 12, 21]);
  assert.deepEqual(retenir([...coins, vu(6, 90, 47)]), [12, 21]);
});
test('un grand dessin lu comme un chiffre est écarté', () => {
  assert.deepEqual(retenir([vu(12, 90, 49), vu(7, 90, 140), vu(7, 90, 150)]), [12]);
});
test('l’inclinaison suit l’alignement des chiffres', () => {
  const g = [{ x0: 0, y0: 20, l: 40, h: 70 }, { x0: 45, y0: 0, l: 40, h: 70 }];
  assert.ok(inclinaison(g) < -.3);
});
