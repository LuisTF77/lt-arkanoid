import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIG } from '../src/config.js';
import { createWorld, nudgeBall, step } from '../src/sim/world.js';

const DT = 1 / CONFIG.sim.hz;
const EMPTY = '.............';
const NONE = { launch: false, fire: false, fireHeld: false };
const A = CONFIG.ball.antiLoop;

// Un dorado en la fila 2 (y de 40 a 48) y un ladrillo de color abajo para que el nivel no termine.
function level() {
  const cells = new Array(18).fill(EMPTY);
  cells[2] = '......G......';
  cells[10] = 'w............';
  return {
    version: 1,
    id: 'std-01',
    name: 't',
    cols: 13,
    rows: 18,
    cells,
    enemies: { gates: [3, 9], maxEnemies: 0, types: ['cono'] },
    objective: 'clear',
  };
}

// Bola atrapada en vertical entre el techo (y = 24) y el dorado: el bucle del que avisó Luis.
function trapped() {
  const world = createWorld(level());
  step(world, { ...NONE, launch: true }, DT);
  const ball = world.balls[0];
  ball.x = 8 + 6 * 16 + 8; // centro del dorado
  ball.y = 32;
  ball.vx = 0;
  ball.vy = -CONFIG.ball.speedStart;
  ball.speed = CONFIG.ball.speedStart;
  return { world, ball };
}

test('por defecto: gira la bola tras 20 rebotes seguidos sin avance', () => {
  assert.equal(A.bounces, 20);
  assert.ok(A.minDeg > 0 && A.maxDeg >= A.minDeg);
});

test('la bola atrapada entre el techo y un dorado sale del bucle', () => {
  const { world, ball } = trapped();
  let nudges = 0;
  let escaped = false;
  for (let i = 0; i < 120 * 30 && !escaped; i++) {
    const events = step(world, NONE, DT);
    nudges += events.filter((e) => e.type === 'antiLoop').length;
    if (ball.y > 48 + ball.r) escaped = true;
  }
  assert.ok(nudges >= 1, 'debe girar al menos una vez');
  assert.ok(escaped, 'la bola debe salir de entre el techo y el dorado');
});

test('no gira antes del rebote 20', () => {
  const { world, ball } = trapped();
  for (let i = 0; i < A.bounces - 1; i++) world.collision.onWallHit(ball);
  assert.equal(ball.vx, 0);
  world.collision.onWallHit(ball);
  assert.notEqual(ball.vx, 0);
  assert.equal(ball.loopBounces, 0);
});

test('tocar la pala o dañar un ladrillo rompible reinicia la cuenta', () => {
  const { world, ball } = trapped();
  for (let i = 0; i < A.bounces - 1; i++) world.collision.onWallHit(ball);
  world.collision.onPaddleHit(ball);
  assert.equal(ball.loopBounces, 0);
  for (let i = 0; i < A.bounces - 1; i++) world.collision.onWallHit(ball);
  const color = world.bricks.list.find((b) => b.destructible);
  world.collision.onBrickHit(color, ball);
  assert.equal(ball.loopBounces, 0);
  const gold = world.bricks.list.find((b) => !b.destructible);
  world.collision.onBrickHit(gold, ball);
  assert.equal(ball.loopBounces, 1);
});

test('el giro conserva la velocidad y el sentido vertical, sin quedar casi horizontal', () => {
  for (const [vx, vy, deg] of [[0, -120, 20], [0, 120, -20], [115, -35, 25], [-115, 35, -25], [115, 35, 25]]) {
    const ball = { vx, vy };
    const speed = Math.hypot(vx, vy);
    nudgeBall(ball, deg);
    assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - speed) < 1e-9);
    assert.equal(Math.sign(ball.vy), Math.sign(vy));
    assert.ok(Math.abs(ball.vy) >= speed * CONFIG.paddle.minVerticalRatio - 1e-9);
  }
});
