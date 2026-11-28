import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runLevel } from '../src/bot.js';
import { CONFIG } from '../src/config.js';
import { STD_LEVELS } from '../src/levels/std-levels.js';
import { validateLevel } from '../src/levels/validate.js';
import { bossPhase } from '../src/sim/boss.js';
import { createWorld, step } from '../src/sim/world.js';

const DT = 1 / CONFIG.sim.hz;
const NONE = { launch: false, fire: false, fireHeld: false };
const BOSS_LEVEL = STD_LEVELS[19];
const B = CONFIG.boss;

// Mundo del jefe en juego, con la bola pegada a la pala para que no se pierda.
function bossWorld(opts) {
  const world = createWorld(BOSS_LEVEL, { levelNumber: 20, ...opts });
  step(world, { ...NONE, launch: true }, DT);
  const ball = world.balls[0];
  ball.stuck = true;
  ball.stickDx = 0;
  ball.vx = 0;
  ball.vy = 0;
  return world;
}

function run(world, seconds, input = NONE) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * CONFIG.sim.hz); i++) events.push(...step(world, input, DT));
  return events;
}

// Coloca una bola libre justo debajo del jefe, subiendo hacia él.
function throwBallAtBoss(world) {
  const b = world.boss;
  const ball = world.balls[0];
  ball.stuck = false;
  ball.x = b.x;
  ball.y = b.y + b.h / 2 + 6;
  ball.vx = 0;
  ball.vy = -120;
  ball.speed = 120;
}

test('el nivel 20 es válido, tiene objetivo boss y crea al jefe', () => {
  assert.equal(validateLevel(BOSS_LEVEL).ok, true);
  assert.equal(BOSS_LEVEL.objective, 'boss');
  const world = createWorld(BOSS_LEVEL, { levelNumber: 20 });
  assert.equal(world.boss.hp, B.hp);
  assert.equal(createWorld(STD_LEVELS[0], {}).boss, null);
});

test('fases según la vida restante: >24, de 12 a 24 y <12', () => {
  assert.equal(bossPhase(36), 0);
  assert.equal(bossPhase(25), 0);
  assert.equal(bossPhase(24), 1);
  assert.equal(bossPhase(12), 1);
  assert.equal(bossPhase(11), 2);
  assert.equal(bossPhase(1), 2);
});

test('los ladrillos no completan el nivel del jefe', () => {
  const world = bossWorld();
  for (const brick of world.bricks.list) {
    brick.alive = false;
  }
  world.bricks.remaining = 0;
  run(world, 1);
  assert.equal(world.phase, 'playing');
});

test('una bola quita una vida al jefe y activa 0,15 s de invulnerabilidad', () => {
  const world = bossWorld();
  throwBallAtBoss(world);
  const events = run(world, 0.1);
  assert.equal(world.boss.hp, B.hp - 1);
  assert.ok(events.some((e) => e.type === 'bossHit'));
  assert.ok(world.boss.invuln > 0);
  // Mientras es invulnerable, otro golpe no cuenta.
  throwBallAtBoss(world);
  step(world, NONE, DT);
  assert.equal(world.boss.hp, B.hp - 1);
  run(world, B.invulnSeconds + 0.05);
  throwBallAtBoss(world);
  run(world, 0.1);
  assert.equal(world.boss.hp, B.hp - 2);
});

test('cada 4 balas del láser valen un golpe', () => {
  const world = bossWorld();
  const boss = world.boss;
  for (let i = 0; i < 3; i++) {
    assert.equal(world.boss.hp, B.hp);
    const events = [];
    // Una bala dentro del jefe.
    world.bullets.push({ x: boss.x, y: boss.y + 4 });
    for (const e of step(world, NONE, DT)) events.push(e);
    assert.equal(world.bullets.length, 0, 'la bala se consume');
  }
  assert.equal(boss.hp, B.hp);
  world.bullets.push({ x: boss.x, y: boss.y + 4 });
  step(world, NONE, DT);
  assert.equal(boss.hp, B.hp - 1);
});

test('dispara los proyectiles de la fase, separados shotSpacing', () => {
  for (const hp of [36, 20, 5]) {
    const shots = B.phases[bossPhase(hp)].shots;
    const world = bossWorld();
    world.boss.hp = hp;
    world.boss.shotTimer = 0.001;
    step(world, NONE, DT);
    step(world, NONE, DT);
    assert.equal(world.boss.shots.length, shots, `vida ${hp}`);
    if (shots > 1) {
      const xs = world.boss.shots.map((s) => s.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - B.shotSpacing) < 1e-6);
    }
  }
});

test('la pala cabe entre dos proyectiles: hay un hueco por el que pasar', () => {
  // Distancia mínima del centro de la pala a cada proyectil: p.w / 2 + 2 (ver updateBoss).
  const need = CONFIG.paddle.wNormal / 2 + 2;
  assert.ok(B.shotSpacing / 2 >= need, 'con esta separación no se puede pasar entre dos proyectiles');
});

test('la bola no puede quedar entre el techo y el jefe', () => {
  const top = B.y - B.h / 2;
  assert.ok(top <= CONFIG.field.top, 'el jefe debe tocar el techo');
});

test('el jefe se mueve de lado a lado y rebota en las paredes', () => {
  const world = bossWorld();
  const xs = [];
  for (let i = 0; i < CONFIG.sim.hz * 10; i++) {
    step(world, NONE, DT);
    xs.push(world.boss.x);
  }
  const minX = CONFIG.field.left + B.w / 2;
  const maxX = CONFIG.field.right - B.w / 2;
  assert.ok(Math.min(...xs) >= minX - 1e-9);
  assert.ok(Math.max(...xs) <= maxX + 1e-9);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 100, 'recorre una buena parte del campo');
});

test('un proyectil que toca la pala cuesta una vida, y con vidas infinitas no', () => {
  const world = bossWorld();
  const lives = world.lives;
  world.boss.shots.push({ x: world.paddle.x, y: world.paddle.y - 2 });
  const events = step(world, NONE, DT);
  assert.ok(events.some((e) => e.type === 'shotHit'));
  assert.equal(world.lives, lives - 1);
  assert.equal(world.boss.shots.length, 0);

  const infinite = bossWorld();
  infinite.infiniteLives = true;
  infinite.boss.shots.push({ x: infinite.paddle.x, y: infinite.paddle.y - 2 });
  step(infinite, NONE, DT);
  assert.equal(infinite.lives, 3);
});

test('un proyectil que falla desaparece por abajo', () => {
  const world = bossWorld();
  world.boss.shots.push({ x: CONFIG.field.left + 4, y: CONFIG.field.bottom - 2 });
  world.paddle.x = CONFIG.field.right - 20;
  run(world, 0.3);
  assert.equal(world.boss.shots.length, 0);
});

test('derrotar al jefe: animación de 2 s, 50 000 puntos, evento y nivel completado', () => {
  const world = bossWorld();
  world.boss.hp = 1;
  throwBallAtBoss(world);
  let events = run(world, 0.1);
  assert.equal(world.boss.state, 'dying');
  assert.ok(events.some((e) => e.type === 'bossDying'));
  assert.equal(world.phase, 'playing');
  assert.equal(world.score, 0);
  events = run(world, B.dyingSeconds + 0.1);
  assert.equal(world.boss.state, 'dead');
  assert.equal(world.phase, 'cleared');
  assert.equal(world.score, B.points);
  assert.ok(events.some((e) => e.type === 'bossDefeated'));
  assert.ok(events.some((e) => e.type === 'levelCleared'));
});

test('durante la animación de muerte el jefe no dispara', () => {
  const world = bossWorld();
  world.boss.hp = 1;
  throwBallAtBoss(world);
  run(world, 0.1);
  run(world, 1);
  assert.equal(world.boss.shots.length, 0);
});

test('salto de nivel se ignora ante el jefe', () => {
  const world = bossWorld();
  world.capsules.push({ code: 'B', x: world.paddle.x, y: world.paddle.y - 5, w: 16, h: 8 });
  run(world, 0.2);
  assert.equal(world.phase, 'playing');
  assert.equal(world.score, 0);
});

test('perder una vida conserva la vida del jefe', () => {
  const world = bossWorld();
  world.boss.hp = 20;
  world.balls[0].stuck = false;
  world.balls[0].y = CONFIG.field.bottom + 20;
  step(world, NONE, DT);
  assert.equal(world.lives, 2);
  assert.equal(world.boss.hp, 20);
});

// Prueba de humo: el bot derrota al jefe dentro del presupuesto de 600 s de tiempo simulado.
// El jefe se puede perder (los proyectiles y la bola pueden coincidir), así que se exige
// una proporción de victorias y no todas.
test('el bot derrota al jefe en al menos el 45 % de 20 partidas', () => {
  const games = 20;
  let wins = 0;
  const failures = [];
  for (let seed = 1; seed <= games; seed++) {
    const result = runLevel(BOSS_LEVEL, 20, { seed });
    if (result.cleared) wins += 1;
    else failures.push(`semilla ${seed}: ${result.phase}, ${result.seconds.toFixed(0)} s`);
  }
  assert.ok(wins / games >= 0.45, `solo ${wins} de ${games}. Fallos: ${failures.join('; ')}`);
});

test('las partidas que gana el bot caben en el presupuesto de 600 s', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const result = runLevel(BOSS_LEVEL, 20, { seed });
    if (result.cleared) assert.ok(result.seconds < 600, `semilla ${seed}: ${result.seconds.toFixed(0)} s`);
  }
});
