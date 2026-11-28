import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runLevel } from '../src/bot.js';
import { STD_LEVELS } from '../src/levels/std-levels.js';

// Prueba de humo: con una semilla fija, el bot limpia los niveles 1 a 19 sin excepciones
// y dentro del presupuesto de 600 s de tiempo simulado (72 000 pasos a 120 Hz).
const PLAYABLE = STD_LEVELS.filter((l) => l.objective !== 'boss');

test('hay 19 niveles con objetivo clear y uno con jefe', () => {
  assert.equal(PLAYABLE.length, 19);
  assert.equal(STD_LEVELS.length, 20);
  assert.equal(STD_LEVELS[19].objective, 'boss');
});

for (const level of PLAYABLE) {
  const n = Number(level.id.slice(4));
  test(`el bot limpia ${level.id} (${level.name})`, () => {
    const result = runLevel(level, n, { seed: n });
    assert.equal(
      result.cleared,
      true,
      `${level.id}: fase ${result.phase}, ${result.remaining} ladrillos restantes tras ${result.seconds.toFixed(0)} s, vidas ${result.lives}`,
    );
  });
}
