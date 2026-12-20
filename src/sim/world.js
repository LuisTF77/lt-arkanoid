import { CONFIG } from '../config.js';
import { createBall, launchBall, setSpeed } from './ball.js';
import { createBricks, hitBrick } from './bricks.js';
import { clearEffects, detonateBomb, fireLaser, spawnCapsule, updateBullets, updateCapsules, updateExplosions } from './capsules.js';
import { moveBall } from './collision.js';
import { collideBallsWithEnemies, createEnemyState, killEnemyAt, updateEnemies } from './enemies.js';
import { bossConfigFor, collideBallsWithBoss, createBoss, hitBossWithBullet, updateBoss } from './boss.js';
import { createPaddle, movePaddle } from './paddle.js';
import { createRng } from './rng.js';
import { addScore, completeLevel, nextExtraAfter } from './rules.js';

// Velocidad con la que sale la bola en un nivel fijo (los niveles propios usan el 1).
export function launchSpeedFor(levelNumber) {
  const B = CONFIG.ball;
  const L = B.levelSpeed;
  if (levelNumber < L.from) return B.speedStart;
  return Math.min(L.max, B.speedStart + (levelNumber - L.from + 1) * L.step);
}

// Estado de una partida en un nivel. No usa DOM, canvas ni audio.
export function createWorld(level, opts = {}) {
  const levelNumber = opts.levelNumber ?? 1;
  const score = opts.score ?? 0;
  const world = {
    level,
    levelNumber,
    bricks: createBricks(level, levelNumber),
    paddle: createPaddle(),
    balls: [],
    capsules: [],
    bullets: [],
    enemies: [],
    enemyState: createEnemyState(),
    boss: level.objective === 'boss' ? createBoss(bossConfigFor(level)) : null,
    // Velocidad de salida de la bola: sube en los niveles de la segunda parte.
    speedStart: launchSpeedFor(levelNumber),
    mode: null, // null | 'L' | 'E' | 'C'
    slow: 0,
    bomb: false, // cápsula X cargada: explota al pulsar lanzar
    explosions: [],
    laserCooldown: 0,
    laserSide: 1,
    lives: opts.lives ?? CONFIG.lives.start,
    score,
    nextExtra: nextExtraAfter(score),
    brickHits: 0,
    // Rebotes desde que se lanzó la bola (paredes, pala y ladrillos) y su aceleración por rebotes.
    bounces: 0,
    ramp: {
      after: opts.ramp?.after ?? CONFIG.ball.ramp.afterBounces,
      step: opts.ramp?.step ?? CONFIG.ball.ramp.step,
    },
    phase: 'ready', // ready | playing | cleared | gameOver
    time: 0,
    rng: createRng(opts.seed ?? 1),
    events: [],
  };
  resetBall(world);

  world.collision = {
    bounds: CONFIG.field,
    grid: world.bricks.grid,
    paddle: world.paddle,
    maxSubstepPx: CONFIG.ball.maxSubstepPx,
    maxAngleDeg: CONFIG.paddle.maxAngleDeg,
    onBrickHit: (brick, ball) => {
      // Dañar un ladrillo rompible cuenta como avance; un dorado, como rebote sin avance.
      if (brick.destructible) resetLoop(ball);
      else countLoop(world, ball);
      damageBrick(world, brick, 'ball');
    },
    onPaddleHit: (ball) => onPaddleHit(world, ball),
    onWallHit: (ball) => {
      world.events.push({ type: 'wallHit' });
      countBounce(world);
      countLoop(world, ball);
    },
  };
  return world;
}

function resetBall(world) {
  const p = world.paddle;
  const ball = createBall(p.x, p.y - CONFIG.ball.radius, CONFIG.ball.radius);
  ball.px = ball.x;
  ball.py = ball.y;
  ball.stickDx = 0;
  world.balls = [ball];
  world.phase = 'ready';
}

// Cuenta un rebote. Pasados `ramp.after` rebotes, cada rebote acelera la bola `ramp.step` px/s.
function countBounce(world) {
  world.bounces += 1;
  const { after, step: inc } = world.ramp;
  if (after <= 0 || inc <= 0 || world.bounces <= after) return;
  for (const b of world.balls) {
    if (b.speed < CONFIG.ball.ramp.maxSpeed) setSpeed(b, Math.min(CONFIG.ball.ramp.maxSpeed, b.speed + inc));
  }
}

// Anti-bucle (CONFIG.ball.antiLoop). Cada bola cuenta sus rebotes seguidos sin tocar la pala ni dañar
// un ladrillo rompible. Al llegar al límite, su dirección gira unos grados (sin cambiar la velocidad)
// para sacarla de trayectorias que se repiten, como un dorado y el techo.
function resetLoop(ball) {
  if (ball) ball.loopBounces = 0;
}

function countLoop(world, ball) {
  const { bounces, minDeg, maxDeg } = CONFIG.ball.antiLoop;
  if (!ball || bounces <= 0) return;
  ball.loopBounces = (ball.loopBounces ?? 0) + 1;
  if (ball.loopBounces < bounces) return;
  ball.loopBounces = 0;
  const side = world.rng() < 0.5 ? -1 : 1;
  const deg = minDeg + (maxDeg - minDeg) * world.rng();
  nudgeBall(ball, side * deg);
  world.events.push({ type: 'antiLoop' });
}

// Gira la dirección de la bola `deg` grados, sin dejarla demasiado horizontal ni cambiar el sentido
// vertical (si iba hacia abajo, sigue hacia abajo).
export function nudgeBall(ball, deg) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed === 0) return;
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  let vx = ball.vx * cos - ball.vy * sin;
  let vy = ball.vx * sin + ball.vy * cos;
  const down = ball.vy >= 0;
  const minVy = speed * CONFIG.paddle.minVerticalRatio;
  if (Math.abs(vy) < minVy || (vy >= 0) !== down) {
    vy = down ? minVy : -minVy;
    vx = Math.sign(vx || 1) * Math.sqrt(speed * speed - vy * vy);
  }
  ball.vx = vx;
  ball.vy = vy;
}

// ¿La bola está acelerando por los rebotes?
export function isRamping(world) {
  const { after, step: inc } = world.ramp;
  return after > 0 && inc > 0 && world.bounces > after;
}

function onPaddleHit(world, ball) {
  world.events.push({ type: 'paddleHit' });
  resetLoop(ball);
  countBounce(world);
  // Atrapar: la bola se queda pegada a la pala hasta que se lance.
  if (world.mode === 'C') {
    ball.stuck = true;
    ball.stickDx = ball.x - world.paddle.x;
    ball.vx = 0;
    ball.vy = 0;
    ball.y = world.paddle.y - ball.r;
  }
}

function damageBrick(world, brick, source) {
  const events = world.events;
  events.push({ type: 'brickHit', col: brick.col, row: brick.row, code: brick.code });
  const result = hitBrick(world.bricks, brick);
  if (result.destroyed) {
    addScore(world, result.points, events);
    events.push({ type: 'brickDestroyed', col: brick.col, row: brick.row, points: result.points });
    if (brick.capsule) spawnCapsule(world, brick, events);
  }
  if (source === 'ball') countBounce(world);
  if (source === 'ball' && brick.destructible) {
    world.brickHits += 1;
    if (world.brickHits % CONFIG.ball.accelEveryHits === 0) {
      for (const b of world.balls) {
        // Si la rampa de rebotes ya pasó de speedMax, esta aceleración no la reduce.
        if (b.speed < CONFIG.ball.speedMax) setSpeed(b, Math.min(CONFIG.ball.speedMax, b.speed + CONFIG.ball.accelStep));
      }
    }
  }
}

// Rompe un ladrillo del todo (explosión de la bomba). Los dorados no se rompen.
function destroyBrick(world, brick) {
  while (brick.alive && brick.destructible) damageBrick(world, brick, 'bomb');
}

function releaseStuckBalls(world) {
  const maxAngle = CONFIG.paddle.maxAngleDeg;
  const half = world.paddle.w / 2;
  for (const b of world.balls) {
    if (!b.stuck) continue;
    const offset = Math.max(-1, Math.min(1, b.stickDx / half));
    launchBall(b, b.speed || world.speedStart, offset * maxAngle);
  }
}

function loseLife(world, events) {
  if (!world.infiniteLives) world.lives -= 1;
  events.push({ type: 'lifeLost', lives: world.lives });
  clearEffects(world);
  world.enemies = [];
  world.enemyState = createEnemyState();
  world.brickHits = 0;
  world.bounces = 0;
  if (world.boss) world.boss.shots = [];
  if (world.lives <= 0) {
    world.phase = 'gameOver';
    events.push({ type: 'gameOver', score: world.score });
  } else {
    resetBall(world);
  }
}

// Avanza un paso de simulación y devuelve la lista de eventos.
export function step(world, input, dt) {
  const events = [];
  world.events = events;
  if (world.phase === 'cleared' || world.phase === 'gameOver') return events;

  world.time += dt;
  world.paddle.px = world.paddle.x;
  for (const b of world.balls) {
    b.px = b.x;
    b.py = b.y;
  }
  movePaddle(world.paddle, input?.targetX, CONFIG.field);

  if (world.phase === 'ready') {
    for (const b of world.balls) {
      b.x = world.paddle.x;
      b.y = world.paddle.y - b.r;
    }
    if (input?.launch) {
      for (const b of world.balls) launchBall(b, world.speedStart, CONFIG.ball.launchAngleDeg);
      world.phase = 'playing';
    }
    return events;
  }

  // Bolas pegadas (atrapar) siguen a la pala; el botón de lanzar las suelta.
  for (const b of world.balls) {
    if (b.stuck) {
      b.x = world.paddle.x + b.stickDx;
      b.y = world.paddle.y - b.r;
    }
  }
  // El botón de lanzar suelta primero las bolas pegadas; si no hay, hace explotar la bomba cargada.
  let bombed = false;
  if (input?.launch) {
    if (world.balls.some((b) => b.stuck)) releaseStuckBalls(world);
    else bombed = detonateBomb(world, events, (brick) => destroyBrick(world, brick));
  }

  // La pulsación que hace explotar la bomba no dispara el láser.
  fireLaser(world, bombed ? { ...input, fire: false, fireHeld: false } : input, dt, events);
  updateExplosions(world, dt);

  const ballDt = world.slow > 0 ? dt * CONFIG.capsule.slowFactor : dt;
  for (const b of world.balls) {
    if (!b.stuck) moveBall(b, world.collision, ballDt);
  }
  collideBallsWithEnemies(world, events);
  collideBallsWithBoss(world, events);
  updateEnemies(world, dt, events);
  const bossResult = updateBoss(world, dt, events);
  updateBullets(
    world,
    dt,
    (brick, source) => damageBrick(world, brick, source),
    (x, y) => killEnemyAt(world, x, y, events) || hitBossWithBullet(world, x, y, events),
  );
  updateCapsules(world, dt, events);
  world.slow = Math.max(0, world.slow - dt);
  if (world.phase !== 'playing') return events;

  // Un proyectil del jefe que toca la pala cuesta una vida.
  if (bossResult.hitPaddle) {
    events.push({ type: 'shotHit' });
    loseLife(world, events);
    return events;
  }

  const before = world.balls.length;
  world.balls = world.balls.filter((b) => b.y - b.r <= CONFIG.field.bottom);
  if (world.balls.length < before) events.push({ type: 'ballLost' });
  if (world.balls.length === 0) {
    loseLife(world, events);
    return events;
  }

  if (world.bricks.remaining === 0 && world.level.objective !== 'boss') {
    completeLevel(world, events);
  }
  return events;
}
