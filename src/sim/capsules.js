import { CONFIG } from '../config.js';
import { createBall } from './ball.js';
import { movePaddle } from './paddle.js';
import { addScore, completeLevel } from './rules.js';

// Las siete cápsulas. Efectos y reglas: especificación, sección 4.
// L, E y C forman un grupo: recoger una quita las otras dos.
export const CAPSULES = {
  L: { name: 'LÁSER', color: '#ff5d5d' },
  E: { name: 'EXPANDIR', color: '#4d7cff' },
  C: { name: 'ATRAPAR', color: '#4cd964' },
  S: { name: 'LENTA', color: '#ff9f43' },
  D: { name: 'MULTIBOLA', color: '#2ed3e6' },
  B: { name: 'SALTO', color: '#d65bff' },
  P: { name: 'VIDA', color: '#ffd83d' },
};

export function setPaddleMode(world, mode) {
  world.mode = mode;
  world.paddle.w = mode === 'E' ? CONFIG.paddle.wExpanded : CONFIG.paddle.wNormal;
  movePaddle(world.paddle, world.paddle.x, CONFIG.field);
}

// Quita todos los efectos y los objetos en vuelo (al perder la última bola).
export function clearEffects(world) {
  setPaddleMode(world, null);
  world.slow = 0;
  world.capsules = [];
  world.bullets = [];
  world.laserCooldown = 0;
}

export function spawnCapsule(world, brick, events) {
  const C = CONFIG.capsule;
  world.capsules.push({
    code: brick.capsule,
    x: brick.x + brick.w / 2,
    y: brick.y + brick.h / 2,
    w: C.w,
    h: C.h,
  });
  events.push({ type: 'capsuleSpawned', code: brick.capsule });
}

function splitBall(world) {
  const source = world.balls.find((b) => !b.stuck);
  if (!source) return;
  const a = (CONFIG.capsule.multiAngleDeg * Math.PI) / 180;
  for (const sign of [-1, 1]) {
    if (world.balls.length >= CONFIG.capsule.maxBalls) break;
    const cos = Math.cos(sign * a);
    const sin = Math.sin(sign * a);
    const ball = createBall(source.x, source.y, source.r);
    ball.vx = source.vx * cos - source.vy * sin;
    ball.vy = source.vx * sin + source.vy * cos;
    ball.speed = source.speed;
    ball.stuck = false;
    world.balls.push(ball);
  }
}

// Aplica el efecto de una cápsula. También sirve como modo de pruebas.
export function applyCapsule(world, code, events) {
  switch (code) {
    case 'L':
    case 'E':
    case 'C':
      setPaddleMode(world, code);
      break;
    case 'S':
      world.slow = CONFIG.capsule.slowSeconds;
      break;
    case 'D':
      splitBall(world);
      break;
    case 'B':
      // En el nivel del jefe se ignora.
      if (world.level.objective !== 'boss') {
        addScore(world, CONFIG.points.skipLevel, events);
        completeLevel(world, events);
      }
      break;
    case 'P':
      world.lives = Math.min(CONFIG.lives.max, world.lives + 1);
      break;
    default:
  }
  events.push({ type: 'capsuleCaught', code });
}

export function updateCapsules(world, dt, events) {
  const p = world.paddle;
  const keep = [];
  for (const c of world.capsules) {
    c.y += CONFIG.capsule.fallSpeed * dt;
    const overlapsX = Math.abs(c.x - p.x) < (c.w + p.w) / 2;
    const overlapsY = c.y + c.h / 2 >= p.y && c.y - c.h / 2 <= p.y + p.h;
    if (overlapsX && overlapsY) {
      applyCapsule(world, c.code, events);
      continue;
    }
    if (c.y - c.h / 2 > CONFIG.field.bottom) continue;
    keep.push(c);
  }
  world.capsules = keep;
}

// Láser: hasta 2 balas a la vez y 4 disparos por segundo, alternando los lados de la pala.
export function fireLaser(world, input, dt, events) {
  const L = CONFIG.laser;
  world.laserCooldown = Math.max(0, world.laserCooldown - dt);
  if (world.mode !== 'L') return;
  if (!(input?.fire || input?.fireHeld)) return;
  if (world.laserCooldown > 0 || world.bullets.length >= L.maxBullets) return;
  const p = world.paddle;
  world.laserSide = world.laserSide === 1 ? -1 : 1;
  world.bullets.push({ x: p.x + world.laserSide * (p.w / 2 - 4), y: p.y - L.bulletH / 2 });
  world.laserCooldown = 1 / L.perSecond;
  events.push({ type: 'laserFired' });
}

export function updateBullets(world, dt, damageBrick, killEnemyAt) {
  const L = CONFIG.laser;
  const grid = world.bricks.grid;
  const keep = [];
  for (const b of world.bullets) {
    b.y -= L.bulletSpeed * dt;
    if (b.y - L.bulletH / 2 < CONFIG.field.top) continue;
    const col = Math.floor((b.x - grid.x) / grid.bw);
    const row = Math.floor((b.y - L.bulletH / 2 - grid.y) / grid.bh);
    const brick = col >= 0 && col < grid.cols && row >= 0 && row < grid.rows ? grid.cells[row * grid.cols + col] : null;
    if (brick && brick.alive) {
      damageBrick(brick, 'bullet');
      continue;
    }
    if (killEnemyAt(b.x, b.y)) continue;
    keep.push(b);
  }
  world.bullets = keep;
}
