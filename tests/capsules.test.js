import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIG } from '../src/config.js';
import { applyCapsule, setPaddleMode } from '../src/sim/capsules.js';
import { createWorld, step } from '../src/sim/world.js';

const DT = 1 / CONFIG.sim.hz;
const EMPTY = '.............';
const NONE = { launch: false, fire: false, fireHeld: false };

function makeLevel({ cells = {}, capsules, enemies, objective = 'clear' } = {}) {
  const rows = new Array(18).fill(EMPTY);
  for (const [r, text] of Object.entries(cells)) rows[Number(r)] = text;
  return {
    version: 1,
    id: 'std-01',
    name: 't',
    cols: 13,
    rows: 18,
    cells: rows,
    capsules,
    enemies: enemies ?? { gates: [3, 9], maxEnemies: 0, types: ['cono', 'orbe'] },
    objective,
  };
}

// Mundo en juego con la bola lanzada.
function playing(level, opts) {
  const world = createWorld(level, opts);
  step(world, { ...NONE, launch: true }, DT);
  assert.equal(world.phase, 'playing');
  return world;
}

// Mundo en juego con la bola pegada a la pala, para que no se pierda.
function parked(level, opts) {
  const world = playing(level, opts);
  const b = world.balls[0];
  b.stuck = true;
  b.stickDx = 0;
  b.vx = 0;
  b.vy = 0;
  return world;
}

function run(world, seconds, input = NONE) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * CONFIG.sim.hz); i++) events.push(...step(world, input, DT));
  return events;
}

const BRICKS = { 5: '.wwwwwwwwwww.' };

test('L, E y C son un grupo: recoger una quita las otras', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'L', []);
  assert.equal(w.mode, 'L');
  assert.equal(w.paddle.w, CONFIG.paddle.wNormal);
  applyCapsule(w, 'E', []);
  assert.equal(w.mode, 'E');
  assert.equal(w.paddle.w, CONFIG.paddle.wExpanded);
  applyCapsule(w, 'C', []);
  assert.equal(w.mode, 'C');
  assert.equal(w.paddle.w, CONFIG.paddle.wNormal);
});

test('expandir mantiene la pala dentro de la zona de juego', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  step(w, { ...NONE, targetX: CONFIG.field.right }, DT);
  setPaddleMode(w, 'E');
  assert.ok(w.paddle.x + w.paddle.w / 2 <= CONFIG.field.right + 1e-9);
});

test('ralentizar reduce la distancia recorrida al 60 %', () => {
  const distance = (slow) => {
    const w = playing(makeLevel({ cells: { 2: '.wwwwwwwwwww.' } }));
    if (slow) applyCapsule(w, 'S', []);
    const b = w.balls[0];
    const x0 = b.x;
    const y0 = b.y;
    run(w, 0.25);
    return Math.hypot(b.x - x0, b.y - y0);
  };
  const ratio = distance(true) / distance(false);
  assert.ok(Math.abs(ratio - CONFIG.capsule.slowFactor) < 0.05, `ratio ${ratio}`);
});

test('ralentizar caduca a los 15 segundos', () => {
  const w = parked(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'S', []);
  run(w, CONFIG.capsule.slowSeconds + 0.1);
  assert.equal(w.slow, 0);
});

test('multibola: una bola pasa a tres con ±20° y respeta el tope de 8', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  const first = w.balls[0];
  const angle = Math.atan2(first.vx, -first.vy);
  applyCapsule(w, 'D', []);
  assert.equal(w.balls.length, 3);
  const angles = w.balls.map((b) => Math.atan2(b.vx, -b.vy) * (180 / Math.PI)).sort((a, b) => a - b);
  const base = angle * (180 / Math.PI);
  assert.ok(Math.abs(angles[0] - (base - 20)) < 0.01);
  assert.ok(Math.abs(angles[2] - (base + 20)) < 0.01);
  for (let i = 0; i < 6; i++) applyCapsule(w, 'D', []);
  assert.equal(w.balls.length, CONFIG.capsule.maxBalls);
});

test('salto de nivel completa el nivel y da 10 000 puntos, salvo contra el jefe', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  const events = [];
  applyCapsule(w, 'B', events);
  assert.equal(w.phase, 'cleared');
  assert.equal(w.score, CONFIG.points.skipLevel);
  assert.ok(events.some((e) => e.type === 'levelCleared'));

  const boss = playing(makeLevel({ cells: BRICKS, objective: 'boss' }));
  applyCapsule(boss, 'B', []);
  assert.equal(boss.phase, 'playing');
  assert.equal(boss.score, 0);
});

test('vida extra respeta el tope', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  for (let i = 0; i < 10; i++) applyCapsule(w, 'P', []);
  assert.equal(w.lives, CONFIG.lives.max);
});

test('perder una bola con otras en juego no cuesta vida; perder la última sí y quita los efectos', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'D', []);
  applyCapsule(w, 'L', []);
  applyCapsule(w, 'S', []);
  const lives = w.lives;
  w.balls[0].y = CONFIG.field.bottom + 20;
  w.balls[0].vy = 100;
  let events = step(w, NONE, DT);
  assert.ok(events.some((e) => e.type === 'ballLost'));
  assert.equal(w.lives, lives);
  assert.equal(w.mode, 'L');
  for (const b of w.balls) {
    b.y = CONFIG.field.bottom + 20;
    b.vy = 100;
  }
  events = step(w, NONE, DT);
  assert.ok(events.some((e) => e.type === 'lifeLost'));
  assert.equal(w.lives, lives - 1);
  assert.equal(w.mode, null);
  assert.equal(w.slow, 0);
  assert.equal(w.phase, 'ready');
  assert.equal(w.paddle.w, CONFIG.paddle.wNormal);
});

test('sin vidas, la partida termina', () => {
  const w = playing(makeLevel({ cells: BRICKS }), { lives: 1 });
  w.balls[0].y = CONFIG.field.bottom + 20;
  const events = step(w, NONE, DT);
  assert.equal(w.phase, 'gameOver');
  assert.ok(events.some((e) => e.type === 'gameOver'));
});

test('láser: como mucho 2 balas a la vez, 4 disparos por segundo y destruye ladrillos', () => {
  const w = parked(makeLevel({ cells: { 8: 'wwwwwwwwwwwww' } }));
  applyCapsule(w, 'L', []);
  let maxBullets = 0;
  let fired = 0;
  const brickCount = w.bricks.remaining;
  for (let i = 0; i < CONFIG.sim.hz; i++) {
    const events = step(w, { ...NONE, fireHeld: true }, DT);
    fired += events.filter((e) => e.type === 'laserFired').length;
    maxBullets = Math.max(maxBullets, w.bullets.length);
  }
  assert.ok(maxBullets <= CONFIG.laser.maxBullets);
  assert.ok(fired >= 1 && fired <= CONFIG.laser.perSecond, `disparos ${fired}`);
  assert.ok(w.bricks.remaining < brickCount, 'una bala debía destruir un ladrillo');
});

test('sin cápsula de láser no se dispara', () => {
  const w = parked(makeLevel({ cells: BRICKS }));
  run(w, 1, { ...NONE, fireHeld: true });
  assert.equal(w.bullets.length, 0);
});

test('un ladrillo con cápsula la suelta al destruirse', () => {
  const w = playing(makeLevel({ cells: { 5: 'w............' }, capsules: { '5,0': 'L' } }));
  const brick = w.bricks.list[0];
  w.events = [];
  w.collision.onBrickHit(brick);
  assert.equal(w.capsules.length, 1);
  assert.equal(w.capsules[0].code, 'L');
  assert.ok(w.events.some((e) => e.type === 'capsuleSpawned'));
});

test('una cápsula que cae sobre la pala se recoge, y si falla desaparece', () => {
  const w = parked(makeLevel({ cells: BRICKS }));
  w.capsules.push({ code: 'E', x: w.paddle.x, y: w.paddle.y - 30, w: 16, h: 8 });
  const events = run(w, 1);
  assert.equal(w.mode, 'E');
  assert.equal(w.capsules.length, 0);
  assert.ok(events.some((e) => e.type === 'capsuleCaught' && e.code === 'E'));

  const miss = parked(makeLevel({ cells: BRICKS }));
  miss.capsules.push({ code: 'L', x: CONFIG.field.right - 10, y: miss.paddle.y - 5, w: 16, h: 8 });
  step(miss, { ...NONE, targetX: CONFIG.field.left }, DT);
  run(miss, 2);
  assert.equal(miss.capsules.length, 0);
  assert.equal(miss.mode, null);
});

test('atrapar: la bola se pega a la pala y se suelta al lanzar', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'C', []);
  const b = w.balls[0];
  b.x = w.paddle.x + 6;
  b.y = w.paddle.y - 8;
  b.vx = 0;
  b.vy = 120;
  b.speed = 120;
  run(w, 0.3);
  assert.equal(b.stuck, true);
  const dx = b.stickDx;
  step(w, { ...NONE, targetX: w.paddle.x + 20 }, DT);
  assert.ok(Math.abs(b.x - (w.paddle.x + dx)) < 1e-9, 'sigue a la pala');
  step(w, { ...NONE, launch: true }, DT);
  assert.equal(b.stuck, false);
  assert.ok(b.vy < 0);
});

test('enemigos: aparecen a los 5 s, como máximo el límite del nivel', () => {
  const level = makeLevel({ cells: BRICKS, enemies: { gates: [3, 9], maxEnemies: 1, types: ['cono'] } });
  const w = parked(level);
  run(w, 4.5);
  assert.equal(w.enemies.length, 0);
  run(w, 1);
  assert.equal(w.enemies.length, 1);
  run(w, 3);
  assert.ok(w.enemies.length <= 1);
});

test('nivel sin enemigos: nunca aparecen', () => {
  const w = parked(makeLevel({ cells: BRICKS }));
  run(w, 20);
  assert.equal(w.enemies.length, 0);
});

test('una bola destruye a un enemigo y suma 100 puntos', () => {
  const level = makeLevel({ cells: BRICKS, enemies: { gates: [3, 9], maxEnemies: 1, types: ['orbe'] } });
  const w = playing(level);
  w.enemies.push({ type: 'orbe', x: 100, y: 150, px: 100, py: 150, w: 12, h: 12, t: 0, age: 0, dir: 1, vDir: 1 });
  const b = w.balls[0];
  b.x = 100;
  b.y = 150;
  b.vx = 0;
  b.vy = -120;
  b.speed = 120;
  const events = step(w, NONE, DT);
  assert.equal(w.enemies.length, 0);
  assert.equal(w.score, CONFIG.points.enemyKill);
  assert.ok(events.some((e) => e.type === 'enemyKilled'));
});

test('un enemigo que toca la pala desaparece sin efecto', () => {
  const level = makeLevel({ cells: BRICKS, enemies: { gates: [3, 9], maxEnemies: 1, types: ['cono'] } });
  const w = parked(level);
  w.enemies.push({ type: 'cono', x: w.paddle.x, y: w.paddle.y, px: w.paddle.x, py: w.paddle.y, w: 12, h: 12, t: 0, age: 0, dir: 1, vDir: 1 });
  const lives = w.lives;
  step(w, NONE, DT);
  assert.equal(w.enemies.length, 0);
  assert.equal(w.lives, lives);
  assert.equal(w.score, 0);
});

test('vida extra por puntuación a los 20 000 y a los 60 000', () => {
  const w = playing(makeLevel({ cells: { 5: 'w............' } }), { score: 19990, lives: 3 });
  const events = [];
  w.events = events;
  w.collision.onBrickHit(w.bricks.list[0]);
  assert.equal(w.lives, 4);
  assert.ok(events.some((e) => e.type === 'extraLife'));
  assert.equal(w.nextExtra, 60000);
});

test('los puntos de un plateado dependen del número de nivel', () => {
  const w = playing(makeLevel({ cells: { 5: 's............' } }), { levelNumber: 10 });
  w.events = [];
  const brick = w.bricks.list[0];
  assert.equal(brick.hitsLeft, 3);
  for (let i = 0; i < 3; i++) w.collision.onBrickHit(brick);
  assert.equal(w.score, 500);
});

// Bola en juego en la casilla (fila, columna) de la rejilla, subiendo.
function ballAt(w, row, col) {
  const g = w.bricks.grid;
  const b = w.balls[0];
  b.x = g.x + col * g.bw + g.bw / 2;
  b.y = g.y + row * g.bh + g.bh / 2;
  b.vx = 0;
  b.vy = -120;
  b.speed = 120;
  return b;
}

test('bomba: queda cargada al recogerla y explota al pulsar lanzar', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'X', []);
  assert.equal(w.bomb, true);
  ballAt(w, 12, 6);
  run(w, 0.1);
  assert.equal(w.bomb, true, 'sin pulsar no explota');
  const events = step(w, { ...NONE, launch: true }, DT);
  assert.equal(w.bomb, false);
  assert.ok(events.some((e) => e.type === 'bombExploded'));
  assert.equal(w.explosions.length, 1);
});

test('bomba: rompe los ladrillos a 3 casillas alrededor en círculo, plateados incluidos, y no los dorados', () => {
  // Rejilla llena entre las filas 2 y 14: plateados en la fila 6 y dorados en la columna 6.
  const cells = {};
  for (let r = 2; r <= 14; r++) cells[r] = r === 6 ? 'sssssssssssss' : 'wwwwwwGwwwwww';
  const w = playing(makeLevel({ cells }), { levelNumber: 20 });
  applyCapsule(w, 'X', []);
  // Hueco donde está la bola, para que no rebote antes de explotar.
  const g = w.bricks.grid;
  const center = g.cells[8 * 13 + 4];
  center.alive = false;
  g.cells[8 * 13 + 4] = null;
  ballAt(w, 8, 4);
  step(w, { ...NONE, launch: true }, DT);
  let expected = 0;
  for (let r = 2; r <= 14; r++) {
    for (let c = 0; c < 13; c++) {
      const brick = w.bricks.list.find((b) => b.row === r && b.col === c);
      const inside = (r - 8) ** 2 + (c - 4) ** 2 <= 12;
      if (inside && brick.code !== 'G' && !(r === 8 && c === 4)) expected += brick.points;
      if (brick.code === 'G') assert.equal(brick.alive, true, `dorado ${r},${c}`);
      else if (r === 8 && c === 4) continue;
      else assert.equal(brick.alive, !inside, `ladrillo ${r},${c} ${inside ? 'dentro' : 'fuera'}`);
    }
  }
  // Borde del círculo (centro en 8,4): (5,5) y (8,7) caen dentro; (5,2) y (6,7) quedan fuera, aunque
  // estarían dentro de un cuadrado de 7 x 7.
  const alive = (r, c) => w.bricks.list.find((b) => b.row === r && b.col === c).alive;
  assert.equal(alive(5, 5), false);
  assert.equal(alive(8, 7), false);
  assert.equal(alive(5, 2), true);
  assert.equal(alive(6, 7), true);
  assert.equal(w.score, expected);
});

test('bomba: tras explotar la bola se divide en 5, hacia arriba y separadas 20°', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'X', []);
  ballAt(w, 12, 6);
  step(w, { ...NONE, launch: true }, DT);
  assert.equal(w.balls.length, CONFIG.capsule.bombBalls);
  const angles = w.balls.map((b) => Math.round(Math.atan2(b.vx, -b.vy) * (180 / Math.PI))).sort((a, b) => a - b);
  assert.deepEqual(angles, [-40, -20, 0, 20, 40]);
  for (const b of w.balls) assert.ok(b.vy < 0 && !b.stuck);
});

test('bomba: respeta el tope de 8 bolas y suelta las cápsulas de los ladrillos rotos', () => {
  const w = playing(makeLevel({ cells: { 5: '.wwwwwwwwwww.' }, capsules: { '5,6': 'P' } }));
  applyCapsule(w, 'D', []);
  applyCapsule(w, 'D', []);
  assert.equal(w.balls.length, 5);
  applyCapsule(w, 'X', []);
  ballAt(w, 7, 6);
  step(w, { ...NONE, launch: true }, DT);
  assert.equal(w.balls.length, CONFIG.capsule.maxBalls);
  assert.ok(w.capsules.some((c) => c.code === 'P'));
});

test('bomba: con bolas pegadas, lanzar las suelta primero y la siguiente pulsación explota', () => {
  const w = parked(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'X', []);
  step(w, { ...NONE, launch: true }, DT);
  assert.equal(w.bomb, true);
  assert.equal(w.balls[0].stuck, false);
  const events = step(w, { ...NONE, launch: true }, DT);
  assert.ok(events.some((e) => e.type === 'bombExploded'));
});

test('bomba: la pulsación que la hace explotar no dispara el láser', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'L', []);
  applyCapsule(w, 'X', []);
  ballAt(w, 12, 6);
  const events = step(w, { ...NONE, launch: true, fire: true, fireHeld: true }, DT);
  assert.ok(events.some((e) => e.type === 'bombExploded'));
  assert.ok(!events.some((e) => e.type === 'laserFired'));
});

test('bomba: perder la última bola descarga la bomba', () => {
  const w = playing(makeLevel({ cells: BRICKS }));
  applyCapsule(w, 'X', []);
  w.balls[0].y = CONFIG.field.bottom + 20;
  step(w, NONE, DT);
  assert.equal(w.phase, 'ready');
  assert.equal(w.bomb, false);
});
