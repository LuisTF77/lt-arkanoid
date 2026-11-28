import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIG } from '../src/config.js';
import { createBall } from '../src/sim/ball.js';
import { createBricks, hitBrick } from '../src/sim/bricks.js';
import { moveBall } from '../src/sim/collision.js';
import { createRng } from '../src/sim/rng.js';

const EMPTY = '.............';

function level(map) {
  const cells = new Array(18).fill(EMPTY);
  for (const [r, text] of Object.entries(map)) cells[Number(r)] = text;
  return { version: 1, id: 'std-01', name: 't', cols: 13, rows: 18, cells, objective: 'clear' };
}

function ctxFor(bricks, hooks = {}) {
  return {
    bounds: CONFIG.field,
    grid: bricks.grid,
    paddle: null,
    maxSubstepPx: CONFIG.ball.maxSubstepPx,
    maxAngleDeg: CONFIG.paddle.maxAngleDeg,
    ...hooks,
  };
}

const DT = 1 / CONFIG.sim.hz;

test('la bola no atraviesa un muro dorado a la velocidad máxima', () => {
  const bricks = createBricks(level({ 8: 'GGGGGGGGGGGGG' }));
  const wallTop = CONFIG.grid.y + 8 * CONFIG.grid.brickH;
  const rng = createRng(7);
  let safety = 0;
  for (let run = 0; run < 40; run++) {
    const ball = createBall(30 + rng() * 150, 150, CONFIG.ball.radius);
    const angle = (rng() * 140 - 70) * (Math.PI / 180);
    ball.vx = CONFIG.ball.speedMax * Math.sin(angle);
    ball.vy = -CONFIG.ball.speedMax * Math.cos(angle);
    ball.speed = CONFIG.ball.speedMax;
    const ctx = ctxFor(bricks);
    for (let i = 0; i < CONFIG.sim.hz * 8; i++) {
      safety += moveBall(ball, ctx, DT).safetyPushes;
      // Suelo de prueba: devuelve la bola hacia arriba.
      if (ball.y > 200) ball.vy = -Math.abs(ball.vy);
      assert.ok(ball.y > wallTop, `la bola cruzó el muro (run ${run}, paso ${i}, y=${ball.y})`);
    }
  }
  assert.equal(safety, 0, 'la comprobación de seguridad no debe actuar en rebotes normales');
});

test('subpasos: nunca mueven la bola más de 4 px', () => {
  const bricks = createBricks(level({}));
  const ball = createBall(100, 150, 3);
  ball.vx = 180;
  ball.vy = -240;
  ball.speed = 300;
  const stats = moveBall(ball, ctxFor(bricks), DT);
  assert.ok(Math.hypot(180, 240) * DT / stats.substeps <= CONFIG.ball.maxSubstepPx + 1e-9);
});

test('empate entre dos ladrillos: golpea primero el de menor columna', () => {
  const bricks = createBricks(level({ 5: '...ww........' }));
  const first = [];
  const ball = createBall(8 + 4 * 16, 24 + 6 * 8 + 3 - 0.5, 3); // justo en la unión de las columnas 3 y 4
  ball.vx = 0;
  ball.vy = -120;
  ball.speed = 120;
  moveBall(ball, ctxFor(bricks, { onBrickHit: (b) => first.push(b.col) }), DT);
  assert.equal(first[0], 3);
});

test('misma entrada, mismo resultado (determinista)', () => {
  const run = () => {
    const bricks = createBricks(level({ 5: '.wwwwwwwwwww.', 6: '.wwwwwwwwwww.' }));
    const ball = createBall(100, 150, 3);
    ball.vx = 90;
    ball.vy = -200;
    ball.speed = Math.hypot(90, 200);
    const order = [];
    const ctx = ctxFor(bricks, { onBrickHit: (b) => { order.push(`${b.row},${b.col}`); hitBrick(bricks, b); } });
    for (let i = 0; i < 600; i++) {
      moveBall(ball, ctx, DT);
      if (ball.y > 200) ball.vy = -Math.abs(ball.vy);
    }
    return order.join('|') + `@${ball.x.toFixed(6)},${ball.y.toFixed(6)}`;
  };
  assert.equal(run(), run());
});

test('comprobación de seguridad: saca la bola de un ladrillo sin cambiar su velocidad', () => {
  // Dos filas de dorados: el reflejo normal saca la bola de una fila y la deja
  // dentro de la otra, y entonces actúa la comprobación de seguridad.
  const bricks = createBricks(level({ 8: 'GGGGGGGGGGGGG', 9: 'GGGGGGGGGGGGG' }));
  const b = bricks.list[6];
  const ball = createBall(b.x + b.w / 2 + 1, b.y + b.h - 1, 3);
  ball.vx = 0;
  ball.vy = 0;
  ball.speed = 0;
  const stats = moveBall(ball, ctxFor(bricks), DT);
  assert.ok(stats.safetyPushes >= 1);
  const inside = bricks.list.some(
    (k) => ball.x > k.x && ball.x < k.x + k.w && ball.y > k.y && ball.y < k.y + k.h,
  );
  assert.equal(inside, false);
  assert.equal(ball.vx, 0);
  assert.equal(ball.vy, 0);
});

test('un ladrillo de color se destruye de un golpe y el plateado de varios', () => {
  const bricks = createBricks(level({ 5: 'ws...........' }), 1);
  const [w, s] = bricks.list;
  assert.equal(hitBrick(bricks, w).destroyed, true);
  assert.equal(hitBrick(bricks, s).destroyed, false);
  assert.equal(hitBrick(bricks, s).destroyed, true);
  assert.equal(bricks.remaining, 0);
});

test('el ángulo de salida de la pala nunca baja del 25 % de componente vertical', () => {
  const cos = Math.cos((CONFIG.paddle.maxAngleDeg * Math.PI) / 180);
  assert.ok(cos >= CONFIG.paddle.minVerticalRatio);
});
