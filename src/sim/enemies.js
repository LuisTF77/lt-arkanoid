import { CONFIG } from '../config.js';
import { addScore } from './rules.js';

// Enemigos: una clase con movimiento parametrizado. Reglas: especificación, sección 5.
export function createEnemyState() {
  return { timer: CONFIG.enemy.firstSpawnSeconds };
}

function overlapsBrick(world, x, y, w, h) {
  const g = world.bricks.grid;
  const c0 = Math.max(0, Math.floor((x - w / 2 - g.x) / g.bw));
  const c1 = Math.min(g.cols - 1, Math.floor((x + w / 2 - g.x) / g.bw));
  const r0 = Math.max(0, Math.floor((y - h / 2 - g.y) / g.bh));
  const r1 = Math.min(g.rows - 1, Math.floor((y + h / 2 - g.y) / g.bh));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const b = g.cells[r * g.cols + c];
      if (b && b.alive) return true;
    }
  }
  return false;
}

function spawn(world, events) {
  const e = world.level.enemies;
  const E = CONFIG.enemy;
  const gate = e.gates[Math.floor(world.rng() * e.gates.length)];
  const type = e.types[Math.floor(world.rng() * e.types.length)];
  const g = world.bricks.grid;
  const enemy = {
    type,
    x: g.x + gate * g.bw + g.bw / 2,
    y: CONFIG.field.top + E.h / 2 + 1,
    px: 0,
    py: 0,
    w: E.w,
    h: E.h,
    t: 0,
    age: 0,
    dir: world.rng() < 0.5 ? -1 : 1,
    vDir: 1,
  };
  enemy.px = enemy.x;
  enemy.py = enemy.y;
  world.enemies.push(enemy);
  events.push({ type: 'enemySpawned', kind: type });
}

export function killEnemy(world, enemy, events) {
  const i = world.enemies.indexOf(enemy);
  if (i < 0) return;
  world.enemies.splice(i, 1);
  addScore(world, CONFIG.points.enemyKill, events);
  events.push({ type: 'enemyKilled', x: enemy.x, y: enemy.y });
}

// Devuelve true si una bala en (x, y) mató a un enemigo.
export function killEnemyAt(world, x, y, events) {
  const hit = world.enemies.find((e) => Math.abs(x - e.x) < e.w / 2 && Math.abs(y - e.y) < e.h / 2);
  if (!hit) return false;
  killEnemy(world, hit, events);
  return true;
}

export function updateEnemies(world, dt, events) {
  const E = CONFIG.enemy;
  const max = world.level.enemies?.maxEnemies ?? 0;
  const F = CONFIG.field;

  if (max > 0 && world.enemies.length < max) {
    world.enemyState.timer -= dt;
    if (world.enemyState.timer <= 0) {
      spawn(world, events);
      world.enemyState.timer = E.spawnMinSeconds + world.rng() * (E.spawnMaxSeconds - E.spawnMinSeconds);
    }
  }

  const p = world.paddle;
  const keep = [];
  for (const e of world.enemies) {
    e.px = e.x;
    e.py = e.y;
    e.t += dt;
    e.age += dt;

    let vx;
    let vy;
    if (e.type === 'cono') {
      vx = E.coneSwayX * Math.cos(e.t * 2.5);
      vy = E.coneSpeedY;
    } else {
      vx = E.orbeSpeedX * e.dir;
      vy = E.orbeSpeedY * e.vDir;
    }

    let nx = e.x + vx * dt;
    if (nx - e.w / 2 < F.left || nx + e.w / 2 > F.right || overlapsBrick(world, nx, e.y, e.w, e.h)) {
      if (e.type === 'orbe') e.dir = -e.dir;
      nx = e.x;
    }
    let ny = e.y + vy * dt;
    if (ny - e.h / 2 < F.top || overlapsBrick(world, nx, ny, e.w, e.h)) {
      if (e.type === 'orbe') e.vDir = -e.vDir;
      ny = e.y;
    }
    e.x = nx;
    e.y = ny;

    if (e.age > E.lifetimeSeconds || e.y - e.h / 2 > F.bottom) continue;
    // Si toca la pala, desaparece sin efecto.
    const touchesPaddle = Math.abs(e.x - p.x) < (e.w + p.w) / 2 && Math.abs(e.y - (p.y + p.h / 2)) < (e.h + p.h) / 2;
    if (touchesPaddle) continue;
    keep.push(e);
  }
  world.enemies = keep;
}

// La bola destruye al enemigo y rebota contra él.
export function collideBallsWithEnemies(world, events) {
  for (const ball of world.balls) {
    if (ball.stuck) continue;
    for (const e of [...world.enemies]) {
      const nx = Math.min(e.x + e.w / 2, Math.max(e.x - e.w / 2, ball.x));
      const ny = Math.min(e.y + e.h / 2, Math.max(e.y - e.h / 2, ball.y));
      const d2 = (ball.x - nx) ** 2 + (ball.y - ny) ** 2;
      if (d2 >= ball.r * ball.r) continue;
      const dx = (ball.x - e.x) / (e.w / 2 + ball.r);
      const dy = (ball.y - e.y) / (e.h / 2 + ball.r);
      if (Math.abs(dx) > Math.abs(dy)) ball.vx = Math.sign(dx || 1) * Math.abs(ball.vx);
      else ball.vy = Math.sign(dy || 1) * Math.abs(ball.vy);
      killEnemy(world, e, events);
    }
  }
}
