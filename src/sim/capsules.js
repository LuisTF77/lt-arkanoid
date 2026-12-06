import { CONFIG } from '../config.js';
import { createBall, launchBall } from './ball.js';
import { movePaddle } from './paddle.js';
import { addScore, completeLevel } from './rules.js';

// Las ocho cápsulas. Efectos y reglas: especificación, sección 4.
// L, E y C forman un grupo: recoger una quita las otras dos.
export const CAPSULES = {
  L: { name: 'LÁSER', color: '#ff5d5d' },
  E: { name: 'EXPANDIR', color: '#4d7cff' },
  C: { name: 'ATRAPAR', color: '#4cd964' },
  S: { name: 'LENTA', color: '#ff9f43' },
  D: { name: 'MULTIBOLA', color: '#2ed3e6' },
  B: { name: 'SALTO', color: '#d65bff' },
  P: { name: 'VIDA', color: '#ffd83d' },
  X: { name: 'BOMBA', color: '#8a93a8' },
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
  world.bomb = false;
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
    case 'X':
      // Bomba: queda cargada hasta pulsar el botón de lanzar (espacio o toque). Una sola carga.
      world.bomb = true;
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

// Bomba: la bola explota, rompe los ladrillos a `bombRadius` casillas a su alrededor, en círculo, salvo los
// dorados, y se divide en `bombBalls` bolas hacia arriba en abanico. Una casilla entra en el círculo si su
// centro está a menos de radio + media casilla, contando en casillas (con radio 3: 37 casillas, 7 de ancho).
// `destroyBrick` rompe un ladrillo del todo (también los plateados). Devuelve si ha explotado.
export function detonateBomb(world, events, destroyBrick) {
  if (!world.bomb) return false;
  const source = world.balls.find((b) => !b.stuck);
  if (!source) return false;
  world.bomb = false;
  const C = CONFIG.capsule;
  const grid = world.bricks.grid;
  const col = Math.floor((source.x - grid.x) / grid.bw);
  const row = Math.floor((source.y - grid.y) / grid.bh);
  const r = C.bombRadius;
  const limit = (r + 0.5) * (r + 0.5);
  let destroyed = 0;
  for (let rr = Math.max(0, row - r); rr <= Math.min(grid.rows - 1, row + r); rr++) {
    for (let cc = Math.max(0, col - r); cc <= Math.min(grid.cols - 1, col + r); cc++) {
      if ((rr - row) ** 2 + (cc - col) ** 2 > limit) continue;
      const brick = grid.cells[rr * grid.cols + cc];
      if (!brick || !brick.alive || !brick.destructible) continue;
      destroyBrick(brick);
      destroyed += 1;
    }
  }
  world.explosions.push({
    x: grid.x + (col - r) * grid.bw,
    y: grid.y + (row - r) * grid.bh,
    w: (2 * r + 1) * grid.bw,
    h: (2 * r + 1) * grid.bh,
    t: 0,
  });
  events.push({ type: 'bombExploded', col, row, destroyed });

  // La bola se divide en 5, en abanico hacia arriba, sin pasar del tope de bolas.
  const speed = source.speed || CONFIG.ball.speedStart;
  const others = world.balls.length - 1;
  const count = Math.max(1, Math.min(C.bombBalls, C.maxBalls - others));
  const spread = C.multiAngleDeg;
  const balls = [];
  for (let i = 0; i < count; i++) {
    const deg = (i - (count - 1) / 2) * spread;
    const ball = i === 0 ? source : createBall(source.x, source.y, source.r);
    launchBall(ball, speed, deg);
    balls.push(ball);
  }
  world.balls.push(...balls.slice(1));
  return true;
}

// La animación de la explosión dura `bombFlashSeconds`.
export function updateExplosions(world, dt) {
  if (world.explosions.length === 0) return;
  for (const e of world.explosions) e.t += dt;
  world.explosions = world.explosions.filter((e) => e.t < CONFIG.capsule.bombFlashSeconds);
}
