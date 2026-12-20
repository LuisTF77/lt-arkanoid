import { CONFIG } from '../config.js';
import { addScore, completeLevel } from './rules.js';

// Jefes de los niveles 20 y 40: una entidad con varias fases según la vida restante.
// Reglas y valores: especificación, sección 6. Cada jefe usa su propia configuración.

// Configuración del jefe de un nivel: el 40 tiene el jefe final; el resto, el del nivel 20.
export function bossConfigFor(level) {
  return level?.id === 'std-40' ? CONFIG.bossFinal : CONFIG.boss;
}

// Índice de fase (de 0 en adelante) para una vida restante.
export function bossPhase(hp, cfg = CONFIG.boss) {
  return cfg.phases.findIndex((p) => hp >= p.minHp);
}

export function createBoss(cfg = CONFIG.boss) {
  const B = cfg;
  const x = (CONFIG.field.left + CONFIG.field.right) / 2;
  return {
    cfg: B,
    x,
    y: B.y,
    px: x,
    py: B.y,
    w: B.w,
    h: B.h,
    hp: B.hp,
    maxHp: B.hp,
    dir: 1,
    invuln: 0,
    shotTimer: B.phases[0].interval,
    state: 'alive', // alive | dying | dead
    dyingT: 0,
    laserHits: 0,
    shots: [],
  };
}

// Resta una vida al jefe. Devuelve false si es invulnerable o ya no está vivo.
function damage(world, events) {
  const b = world.boss;
  if (!b || b.state !== 'alive' || b.invuln > 0) return false;
  b.hp -= 1;
  b.invuln = b.cfg.invulnSeconds;
  events.push({ type: 'bossHit', hp: b.hp });
  if (b.hp <= 0) {
    b.state = 'dying';
    b.dyingT = 0;
    b.shots = [];
    events.push({ type: 'bossDying' });
  }
  return true;
}

// La bola rebota contra el jefe y le quita una vida (salvo durante la invulnerabilidad).
export function collideBallsWithBoss(world, events) {
  const b = world.boss;
  if (!b || b.state !== 'alive') return;
  const left = b.x - b.w / 2;
  const right = b.x + b.w / 2;
  const top = b.y - b.h / 2;
  const bottom = b.y + b.h / 2;
  for (const ball of world.balls) {
    if (ball.stuck) continue;
    const nx = Math.min(right, Math.max(left, ball.x));
    const ny = Math.min(bottom, Math.max(top, ball.y));
    if ((ball.x - nx) ** 2 + (ball.y - ny) ** 2 >= ball.r * ball.r) continue;
    const ox = Math.min(ball.x + ball.r, right) - Math.max(ball.x - ball.r, left);
    const oy = Math.min(ball.y + ball.r, bottom) - Math.max(ball.y - ball.r, top);
    if (ox < oy) {
      const dir = ball.x < b.x ? -1 : 1;
      ball.x = dir < 0 ? left - ball.r : right + ball.r;
      ball.vx = dir * Math.abs(ball.vx);
    } else {
      const dir = ball.y < b.y ? -1 : 1;
      ball.y = dir < 0 ? top - ball.r : bottom + ball.r;
      ball.vy = dir * Math.abs(ball.vy);
    }
    damage(world, events);
  }
}

// Una bala del láser en (x, y). Cada `laserBulletsPerHit` balas valen un golpe. Devuelve true si la bala se consume.
export function hitBossWithBullet(world, x, y, events) {
  const b = world.boss;
  if (!b || b.state !== 'alive') return false;
  if (Math.abs(x - b.x) >= b.w / 2 || Math.abs(y - b.y) >= b.h / 2) return false;
  b.laserHits += 1;
  if (b.laserHits >= b.cfg.laserBulletsPerHit) {
    b.laserHits = 0;
    damage(world, events);
  }
  return true;
}

// Mueve al jefe, dispara y mueve los proyectiles. Devuelve { hitPaddle }.
export function updateBoss(world, dt, events) {
  const b = world.boss;
  if (!b) return { hitPaddle: false };
  const B = b.cfg;
  const F = CONFIG.field;
  b.px = b.x;
  b.py = b.y;
  if (b.invuln > 0) b.invuln = Math.max(0, b.invuln - dt);

  if (b.state === 'dying') {
    b.dyingT += dt;
    if (b.dyingT >= B.dyingSeconds) {
      b.state = 'dead';
      addScore(world, B.points, events);
      events.push({ type: 'bossDefeated' });
      completeLevel(world, events);
    }
    return { hitPaddle: false };
  }
  if (b.state === 'dead') return { hitPaddle: false };

  const phase = B.phases[bossPhase(b.hp, B)];
  b.x += b.dir * phase.speedX * dt;
  const minX = F.left + b.w / 2;
  const maxX = F.right - b.w / 2;
  if (b.x < minX) {
    b.x = minX;
    b.dir = 1;
  } else if (b.x > maxX) {
    b.x = maxX;
    b.dir = -1;
  }

  b.shotTimer -= dt;
  if (b.shotTimer <= 0) {
    b.shotTimer = phase.interval;
    const vy = phase.shotSpeed ?? B.shotSpeed;
    const y = b.y + b.h / 2;
    const offsets = [];
    for (let i = 0; i < phase.shots; i++) offsets.push((i - (phase.shots - 1) / 2) * B.shotSpacing);
    // Disparo dirigido: el proyectil más cercano a la pala apunta a donde está ahora, con la
    // pendiente limitada. Toda la ráfaga lleva la misma dirección, así que los huecos se mantienen.
    let vx = 0;
    if (phase.aimed) {
      const px = world.paddle.x;
      const near = offsets.reduce((best, o) => (Math.abs(b.x + o - px) < Math.abs(b.x + best - px) ? o : best));
      const slope = (px - (b.x + near)) / Math.max(1, world.paddle.y - y);
      vx = Math.max(-B.maxAimSlope, Math.min(B.maxAimSlope, slope)) * vy;
    }
    for (const offset of offsets) b.shots.push({ x: b.x + offset, y, vx, vy });
    events.push({ type: 'bossShot' });
  }

  const p = world.paddle;
  const keep = [];
  let hitPaddle = false;
  for (const s of b.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const overlapsX = Math.abs(s.x - p.x) < p.w / 2 + 2;
    const overlapsY = s.y + 4 >= p.y && s.y - 4 <= p.y + p.h;
    if (overlapsX && overlapsY) {
      hitPaddle = true;
      continue;
    }
    if (s.y - 4 > F.bottom || s.x < F.left - 4 || s.x > F.right + 4) continue;
    keep.push(s);
  }
  b.shots = keep;
  return { hitPaddle };
}
