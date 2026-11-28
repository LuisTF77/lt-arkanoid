import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIG } from '../src/config.js';
import { createWorld, isRamping, step } from '../src/sim/world.js';

const DT = 1 / CONFIG.sim.hz;
const EMPTY = '.............';
const NONE = { launch: false, fire: false, fireHeld: false };
const R = CONFIG.ball.ramp;

function level() {
  const cells = new Array(18).fill(EMPTY);
  cells[3] = '.wwwwwwwwwww.';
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

function playing(opts) {
  const world = createWorld(level(), opts);
  step(world, { ...NONE, launch: true }, DT);
  return world;
}

// Simula un rebote en una pared.
const wall = (world) => world.collision.onWallHit();

test('por defecto: 200 rebotes, 1 px/s por rebote y tope de 480 px/s', () => {
  assert.equal(R.afterBounces, 200);
  assert.equal(R.step, 1);
  assert.equal(R.maxSpeed, 480);
  const world = playing();
  assert.deepEqual(world.ramp, { after: 200, step: 1 });
});

test('no acelera hasta pasar el umbral y después suma el aumento en cada rebote', () => {
  const world = playing({ ramp: { after: 200, step: 1 } });
  world.events = [];
  const start = world.balls[0].speed;
  for (let i = 0; i < 200; i++) wall(world);
  assert.equal(world.bounces, 200);
  assert.equal(world.balls[0].speed, start, 'con 200 rebotes todavía no acelera');
  assert.equal(isRamping(world), false);
  wall(world);
  assert.equal(world.balls[0].speed, start + 1);
  assert.equal(isRamping(world), true);
  for (let i = 0; i < 9; i++) wall(world);
  assert.equal(world.balls[0].speed, start + 10);
});

test('el umbral y el aumento son configurables', () => {
  const world = playing({ ramp: { after: 5, step: 4 } });
  world.events = [];
  const start = world.balls[0].speed;
  for (let i = 0; i < 5; i++) wall(world);
  assert.equal(world.balls[0].speed, start);
  wall(world);
  assert.equal(world.balls[0].speed, start + 4);
});

test('con umbral 0 o aumento 0 no acelera nunca', () => {
  for (const ramp of [{ after: 0, step: 5 }, { after: 10, step: 0 }]) {
    const world = playing({ ramp });
    world.events = [];
    const start = world.balls[0].speed;
    for (let i = 0; i < 500; i++) wall(world);
    assert.equal(world.balls[0].speed, start, JSON.stringify(ramp));
    assert.equal(isRamping(world), false);
  }
});

test('la velocidad no pasa de 480 px/s', () => {
  const world = playing({ ramp: { after: 0.5, step: 20 } });
  world.events = [];
  world.ramp.after = 1;
  for (let i = 0; i < 100; i++) wall(world);
  assert.equal(world.balls[0].speed, R.maxSpeed);
  assert.ok(Math.hypot(world.balls[0].vx, world.balls[0].vy) <= R.maxSpeed + 1e-6);
});

test('la aceleración por golpes a ladrillos no reduce una velocidad que ya pasó de 300', () => {
  const world = playing({ ramp: { after: 0, step: 0 } });
  world.events = [];
  const ball = world.balls[0];
  ball.speed = 400;
  ball.vx = 0;
  ball.vy = -400;
  world.brickHits = CONFIG.ball.accelEveryHits - 1;
  world.collision.onBrickHit(world.bricks.list[0]);
  assert.equal(ball.speed, 400);
});

test('los golpes a ladrillos y a la pala también cuentan como rebotes', () => {
  const world = playing({ ramp: { after: 1000, step: 1 } });
  world.events = [];
  const before = world.bounces;
  world.collision.onBrickHit(world.bricks.list[0]);
  world.collision.onPaddleHit(world.balls[0]);
  world.collision.onWallHit();
  assert.equal(world.bounces, before + 3);
});

test('al perder una vida el contador de rebotes y la velocidad se reinician', () => {
  const world = playing({ ramp: { after: 3, step: 10 } });
  world.events = [];
  for (let i = 0; i < 10; i++) wall(world);
  assert.ok(world.balls[0].speed > CONFIG.ball.speedStart);
  world.balls[0].y = CONFIG.field.bottom + 20;
  step(world, NONE, DT);
  assert.equal(world.phase, 'ready');
  assert.equal(world.bounces, 0);
  step(world, { ...NONE, launch: true }, DT);
  assert.equal(world.balls[0].speed, CONFIG.ball.speedStart);
});

test('la aceleración se aplica a todas las bolas (multibola)', () => {
  const world = playing({ ramp: { after: 0, step: 0 } });
  world.events = [];
  const a = world.balls[0];
  world.balls.push({ ...a, vx: 30, vy: -100, speed: a.speed });
  world.ramp = { after: 2, step: 3 };
  for (let i = 0; i < 5; i++) wall(world);
  assert.equal(world.balls[0].speed, CONFIG.ball.speedStart + 9);
  assert.equal(world.balls[1].speed, CONFIG.ball.speedStart + 9);
});

test('una partida larga acelera sola: después de un rato la bola va más rápido que al lanzarla', () => {
  const world = playing({ ramp: { after: 20, step: 2 } });
  // Sin ladrillos cercanos ni pala: la bola rebota en paredes y techo; el suelo la devuelve.
  world.bricks.list.forEach((b) => {
    b.alive = false;
    world.bricks.grid.cells[b.row * world.bricks.grid.cols + b.col] = null;
  });
  world.bricks.remaining = 99;
  for (let i = 0; i < CONFIG.sim.hz * 120; i++) {
    const ball = world.balls[0];
    if (ball.y > 220 && ball.vy > 0) {
      ball.vy = -ball.vy;
      world.collision.onPaddleHit(ball);
    }
    world.events = [];
    for (const b of world.balls) b.stuck = false;
    step(world, NONE, DT);
    if (world.phase !== 'playing') break;
  }
  assert.ok(world.bounces > 20);
  assert.ok(world.balls[0].speed > CONFIG.ball.speedStart);
});
