import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STD_LEVELS } from '../src/levels/std-levels.js';
import { validateLevel } from '../src/levels/validate.js';

const EMPTY = '.............';

function base(overrides = {}) {
  const cells = new Array(18).fill(EMPTY);
  cells[5] = '.ww..........';
  return {
    version: 1,
    id: 'std-01',
    name: 'Prueba',
    cols: 13,
    rows: 18,
    cells,
    objective: 'clear',
    ...overrides,
  };
}

test('los niveles fijos pasan el validador', () => {
  assert.ok(STD_LEVELS.length >= 3);
  for (const level of STD_LEVELS) {
    const result = validateLevel(level);
    assert.deepEqual(result.errors, [], `${level.id}: ${result.errors.join('; ')}`);
  }
});

test('los ids de los niveles fijos son únicos y consecutivos', () => {
  const ids = STD_LEVELS.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id, i) => assert.equal(id, `std-${String(i + 1).padStart(2, '0')}`));
});

test('rechaza un código de celda desconocido', () => {
  const level = base();
  level.cells[5] = '.wx..........';
  assert.equal(validateLevel(level).ok, false);
});

test('rechaza un nivel sin ladrillos destruibles', () => {
  const level = base();
  level.cells[5] = '.GG..........';
  assert.equal(validateLevel(level).ok, false);
});

test('rechaza un ladrillo encerrado por dorados', () => {
  const level = base();
  level.cells[4] = 'GGG..........';
  level.cells[5] = 'GwG..........';
  level.cells[6] = 'GGG..........';
  level.cells[7] = '.............';
  const result = validateLevel(level);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('inalcanzables')));
});

test('rechaza el objetivo boss fuera de std-20 y std-40', () => {
  assert.equal(validateLevel(base({ objective: 'boss' })).ok, false);
  assert.equal(validateLevel(base({ id: 'std-39', objective: 'boss' })).ok, false);
  assert.equal(validateLevel(base({ id: 'std-40', objective: 'boss' })).ok, true);
});

test('acepta ids std-01 a std-40 y rechaza std-41', () => {
  assert.equal(validateLevel(base({ id: 'std-40' })).ok, true);
  assert.equal(validateLevel(base({ id: 'std-30' })).ok, true);
  assert.equal(validateLevel(base({ id: 'std-41' })).ok, false);
  assert.equal(validateLevel(base({ id: 'std-00' })).ok, false);
});

test('rechaza una cápsula sobre un ladrillo dorado o sobre una celda vacía', () => {
  const gold = base();
  gold.cells[5] = '.wG..........';
  gold.capsules = { '5,2': 'L' };
  assert.equal(validateLevel(gold).ok, false);
  const empty = base({ capsules: { '0,0': 'L' } });
  assert.equal(validateLevel(empty).ok, false);
});

test('rechaza una rejilla de tamaño incorrecto y un id inválido', () => {
  assert.equal(validateLevel(base({ cols: 12 })).ok, false);
  assert.equal(validateLevel(base({ id: 'nivel-1' })).ok, false);
  const short = base();
  short.cells = short.cells.slice(0, 17);
  assert.equal(validateLevel(short).ok, false);
});

test('los niveles usr- necesitan createdAt', () => {
  const usr = base({ id: 'usr-123e4567-e89b-12d3-a456-426614174000' });
  assert.equal(validateLevel(usr).ok, false);
  usr.createdAt = '2026-11-28T00:00:00Z';
  assert.equal(validateLevel(usr).ok, true);
});

test('no lanza con entradas mal formadas', () => {
  for (const bad of [null, undefined, 3, 'x', [], {}]) {
    assert.equal(validateLevel(bad).ok, false);
  }
});

test('la segunda parte es más difícil: plateados más duros y bola más rápida', async () => {
  const { silverHits } = await import('../src/sim/bricks.js');
  const { launchSpeedFor } = await import('../src/sim/world.js');
  const { CONFIG } = await import('../src/config.js');
  assert.equal(silverHits(20), 4);
  assert.equal(silverHits(30), 4);
  assert.equal(silverHits(31), 5);
  assert.equal(silverHits(40), 5);
  assert.equal(launchSpeedFor(1), CONFIG.ball.speedStart);
  assert.equal(launchSpeedFor(20), CONFIG.ball.speedStart);
  assert.ok(launchSpeedFor(21) > launchSpeedFor(20));
  assert.ok(launchSpeedFor(39) > launchSpeedFor(21));
  assert.ok(launchSpeedFor(40) <= CONFIG.ball.levelSpeed.max);
});
