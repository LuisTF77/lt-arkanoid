import { CONFIG } from './config.js';
import { createRng } from './sim/rng.js';
import { createWorld, step } from './sim/world.js';

// Jugador automático sin dibujo. Sirve para las pruebas de humo y para el autoplay de ?debug=1.
// Predice dónde aterriza la bola y apunta a un ladrillo elegido al azar (con semilla).
export function createBot(seed = 1) {
  const rng = createRng(seed);
  let chosen = null; // desplazamiento elegido para el descenso actual
  let lastUrgent = null;
  let stuckFor = 0;
  let sinceLastBrick = 0;
  let lastRemaining = Infinity;

  // Primer ladrillo que toca una bola lanzada desde (x0, y0) con un ángulo, doblando en
  // las paredes y el techo. Devuelve null si baja otra vez sin tocar nada.
  function firstBrickOnRay(world, x0, y0, angleDeg) {
    const F = CONFIG.field;
    const g = world.bricks.grid;
    const a = (angleDeg * Math.PI) / 180;
    let dx = Math.sin(a) * 2;
    let dy = -Math.cos(a) * 2;
    let x = x0;
    let y = y0;
    for (let i = 0; i < 500; i++) {
      x += dx;
      y += dy;
      if (x < F.left + 3 || x > F.right - 3) {
        dx = -dx;
        x += dx * 2;
      }
      if (y < F.top + 3) {
        dy = -dy;
        y += dy * 2;
      }
      if (y > y0) return null;
      const boss = world.boss;
      if (boss && boss.state === 'alive' && Math.abs(x - boss.x) < boss.w / 2 && Math.abs(y - boss.y) < boss.h / 2) {
        return { destructible: true, isBoss: true };
      }
      const col = Math.floor((x - g.x) / g.bw);
      const row = Math.floor((y - g.y) / g.bh);
      if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) continue;
      const b = g.cells[row * g.cols + col];
      if (b && b.alive) return b;
    }
    return null;
  }

  // Elige al azar un ángulo de salida cuyo primer impacto sea un ladrillo destructible.
  function chooseOffset(world, landX) {
    const valid = [];
    const onBoss = [];
    for (let o = -0.9; o <= 0.9001; o += 0.1) {
      const hit = firstBrickOnRay(world, landX, CONFIG.paddle.y, o * CONFIG.paddle.maxAngleDeg);
      if (hit && hit.destructible) valid.push(o);
      if (hit?.isBoss) onBoss.push(o);
    }
    // Contra el jefe se apunta al jefe, no a los ladrillos de los flancos.
    const pool = onBoss.length > 0 ? onBoss : valid;
    if (pool.length === 0) return rng() * 1.8 - 0.9;
    return pool[Math.floor(rng() * pool.length)];
  }

  // Esquiva los proyectiles del jefe: si uno llegará a la pala antes que la bola, se aparta.
  function dodge(world, desired, ballTime, landX) {
    const boss = world.boss;
    if (!boss || boss.shots.length === 0) return desired;
    const F = CONFIG.field;
    const p = world.paddle;
    const threats = boss.shots
      .map((s) => {
        const t = (p.y - s.y) / s.vy;
        // Los disparos dirigidos del jefe final también se mueven en horizontal.
        return { x: s.x + s.vx * Math.max(0, t), t };
      })
      // Un proyectil sigue tocando la fila de la pala hasta unos 0,3 s después de pasar por ella.
      .filter((s) => s.t > -0.5 && s.t < 1.6);
    if (threats.length === 0) return desired;
    // El proyectil toca la pala a menos de p.w / 2 + 2 px: se deja 1 px de margen.
    const safe = (x) => !threats.some((s) => Math.abs(s.x - x) < p.w / 2 + 3);
    if (safe(desired)) return desired;
    // Con una bola a punto de llegar, se busca un punto seguro desde el que aún se pueda golpear.
    if (landX !== undefined) {
      const reach = p.w / 2 - 3;
      let best = null;
      for (let x = landX - reach; x <= landX + reach; x += 2) {
        if (x < F.left || x > F.right || !safe(x)) continue;
        if (best === null || Math.abs(x - desired) < Math.abs(best - desired)) best = x;
      }
      if (best !== null) return best;
      // Sin punto seguro y con la bola a punto de llegar, se atiende a la bola.
      const firstShot = Math.min(...threats.map((s) => s.t));
      if (ballTime < firstShot - 0.1) return desired;
    }
    for (let d = 4; d < F.right - F.left; d += 4) {
      for (const x of [desired - d, desired + d]) {
        if (x >= F.left && x <= F.right && safe(x)) return x;
      }
    }
    return desired;
  }

  // x donde la bola llegará a la altura de la pala, doblando en las paredes.
  function landingX(ball) {
    const F = CONFIG.field;
    const padY = CONFIG.paddle.y - ball.r;
    const t = (padY - ball.y) / ball.vy;
    const width = F.right - F.left - 2 * ball.r;
    let u = ball.x - F.left - ball.r + ball.vx * t;
    u = ((u % (2 * width)) + 2 * width) % (2 * width);
    if (u > width) u = 2 * width - u;
    return F.left + ball.r + u;
  }

  return function decide(world, dt) {
    const F = CONFIG.field;
    const p = world.paddle;
    const input = {
      targetX: p.x,
      launch: false,
      fire: false,
      fireHeld: world.mode === 'L',
      pause: false,
    };

    // Progreso: ladrillos que quedan y vida del jefe.
    const progress = world.bricks.remaining + (world.boss ? world.boss.hp : 0);
    if (progress < lastRemaining) {
      lastRemaining = progress;
      sinceLastBrick = 0;
    } else {
      sinceLastBrick += dt;
    }

    if (world.phase === 'ready') {
      input.launch = true;
      return input;
    }

    // Bolas pegadas por la cápsula de atrapar: se sueltan tras un momento.
    if (world.balls.some((b) => b.stuck)) {
      stuckFor += dt;
      if (stuckFor > 0.4) {
        input.launch = true;
        stuckFor = 0;
      }
    } else {
      stuckFor = 0;
      // Bomba cargada: el bot la hace explotar en cuanto puede.
      if (world.bomb) input.launch = true;
    }

    // Bola más urgente: la que baja y llegará antes a la pala.
    let urgent = null;
    let best = Infinity;
    for (const b of world.balls) {
      if (b.stuck || b.vy <= 0) continue;
      const t = (CONFIG.paddle.y - b.r - b.y) / b.vy;
      if (t < best) {
        best = t;
        urgent = b;
      }
    }
    // Un ángulo nuevo por cada descenso: al cambiar de bola o al volver a subir, se elige otro.
    if (urgent !== lastUrgent) chosen = null;
    lastUrgent = urgent;
    if (!urgent) {
      input.targetX = dodge(world, p.x, Infinity);
      return input;
    }

    const landX = landingX(urgent);
    // Un ángulo por descenso. Si hace mucho que no cae un ladrillo, se prueban ángulos al azar.
    if (chosen === null) chosen = sinceLastBrick < 20 ? chooseOffset(world, landX) : rng() * 1.8 - 0.9;
    const desired = Math.min(F.right, Math.max(F.left, landX - chosen * (p.w / 2)));
    input.targetX = dodge(world, desired, best, landX);
    return input;
  };
}

// Juega un nivel completo sin dibujar. Devuelve el resultado.
export function runLevel(level, levelNumber, { seed = 1, maxSteps = CONFIG.sim.hz * 600 } = {}) {
  const world = createWorld(level, { levelNumber, seed });
  const bot = createBot(seed);
  const dt = 1 / CONFIG.sim.hz;
  let steps = 0;
  while (steps < maxSteps && world.phase !== 'cleared' && world.phase !== 'gameOver') {
    step(world, bot(world, dt), dt);
    steps += 1;
  }
  return {
    cleared: world.phase === 'cleared',
    phase: world.phase,
    seconds: steps * dt,
    lives: world.lives,
    score: world.score,
    remaining: world.bricks.remaining,
  };
}
