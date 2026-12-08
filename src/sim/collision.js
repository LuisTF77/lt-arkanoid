// Colisiones de la bola: paso fijo con subpasos, sin barrido continuo.
// Reglas en docs/designs/arkanoid-rules-spec.md, sección 2.

const EPS = 1e-9;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Penetración del círculo en el rectángulo, o 0 si no se tocan.
function penetration(ball, rect) {
  const nx = clamp(ball.x, rect.x, rect.x + rect.w);
  const ny = clamp(ball.y, rect.y, rect.y + rect.h);
  const dx = ball.x - nx;
  const dy = ball.y - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 >= ball.r * ball.r) return 0;
  if (d2 > 0) return ball.r - Math.sqrt(d2);
  // El centro está dentro del rectángulo.
  const inner = Math.min(
    ball.x - rect.x,
    rect.x + rect.w - ball.x,
    ball.y - rect.y,
    rect.y + rect.h - ball.y,
  );
  return ball.r + inner;
}

function centerInside(ball, rect) {
  return ball.x > rect.x && ball.x < rect.x + rect.w && ball.y > rect.y && ball.y < rect.y + rect.h;
}

// Ladrillos vivos cuyo rectángulo toca la caja de la bola.
function nearbyBricks(ball, grid) {
  const out = [];
  const c0 = Math.max(0, Math.floor((ball.x - ball.r - grid.x) / grid.bw));
  const c1 = Math.min(grid.cols - 1, Math.floor((ball.x + ball.r - grid.x) / grid.bw));
  const r0 = Math.max(0, Math.floor((ball.y - ball.r - grid.y) / grid.bh));
  const r1 = Math.min(grid.rows - 1, Math.floor((ball.y + ball.r - grid.y) / grid.bh));
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const b = grid.cells[row * grid.cols + col];
      if (b && b.alive) out.push(b);
    }
  }
  return out;
}

function resolveWalls(ball, ctx) {
  const f = ctx.bounds;
  let hit = false;
  if (ball.x - ball.r < f.left) {
    ball.x = f.left + ball.r;
    ball.vx = Math.abs(ball.vx);
    hit = true;
  } else if (ball.x + ball.r > f.right) {
    ball.x = f.right - ball.r;
    ball.vx = -Math.abs(ball.vx);
    hit = true;
  }
  if (ball.y - ball.r < f.top) {
    ball.y = f.top + ball.r;
    ball.vy = Math.abs(ball.vy);
    hit = true;
  }
  if (hit) ctx.onWallHit?.(ball);
}

function resolvePaddle(ball, ctx) {
  const p = ctx.paddle;
  if (!p || ball.vy <= 0) return;
  const rect = { x: p.x - p.w / 2, y: p.y, w: p.w, h: p.h };
  if (penetration(ball, rect) === 0) return;
  if (ball.y > rect.y + rect.h) return; // la bola ya pasó por debajo de la pala
  const offset = clamp((ball.x - p.x) / (p.w / 2), -1, 1);
  const maxAngle = (ctx.maxAngleDeg * Math.PI) / 180;
  const angle = offset * maxAngle;
  const speed = Math.hypot(ball.vx, ball.vy);
  ball.vx = speed * Math.sin(angle);
  ball.vy = -speed * Math.cos(angle);
  ball.y = rect.y - ball.r;
  ctx.onPaddleHit?.(ball, offset);
}

function resolveBricks(ball, ctx, stats) {
  const hits = nearbyBricks(ball, ctx.grid);
  let best = null;
  let bestPen = 0;
  for (const b of hits) {
    const pen = penetration(ball, b);
    if (pen === 0) continue;
    if (
      best === null ||
      pen > bestPen + EPS ||
      (Math.abs(pen - bestPen) <= EPS && (b.row < best.row || (b.row === best.row && b.col < best.col)))
    ) {
      best = b;
      bestPen = pen;
    }
  }
  if (best) {
    const b = best;
    const ox = Math.min(ball.x + ball.r, b.x + b.w) - Math.max(ball.x - ball.r, b.x);
    const oy = Math.min(ball.y + ball.r, b.y + b.h) - Math.max(ball.y - ball.r, b.y);
    const dirX = ball.x < b.x + b.w / 2 ? -1 : 1;
    const dirY = ball.y < b.y + b.h / 2 ? -1 : 1;
    const reflectX = ox < oy + EPS;
    const reflectY = oy < ox + EPS;
    if (reflectX) {
      ball.x = dirX < 0 ? b.x - ball.r : b.x + b.w + ball.r;
      ball.vx = dirX * Math.abs(ball.vx);
    }
    if (reflectY) {
      ball.y = dirY < 0 ? b.y - ball.r : b.y + b.h + ball.r;
      ball.vy = dirY * Math.abs(ball.vy);
    }
    ctx.onBrickHit?.(b, ball);
  }
  safetyCheck(ball, ctx, stats);
}

// Si el centro de la bola quedó dentro de un ladrillo, la saca por el lado
// más cercano sin cambiar su velocidad.
function safetyCheck(ball, ctx, stats) {
  for (let pass = 0; pass < 2; pass++) {
    const inside = nearbyBricks(ball, ctx.grid).find((b) => centerInside(ball, b));
    if (!inside) return;
    // Salidas posibles, de la más cercana a la más lejana. Se elige la primera
    // que no deja el centro dentro de otro ladrillo.
    const exits = [
      { d: ball.x - inside.x, x: inside.x - ball.r, y: ball.y },
      { d: inside.x + inside.w - ball.x, x: inside.x + inside.w + ball.r, y: ball.y },
      { d: ball.y - inside.y, x: ball.x, y: inside.y - ball.r },
      { d: inside.y + inside.h - ball.y, x: ball.x, y: inside.y + inside.h + ball.r },
    ].sort((a, b) => a.d - b.d);
    const free = exits.find((e) => {
      const probe = { x: e.x, y: e.y, r: ball.r };
      return !nearbyBricks(probe, ctx.grid).some((b) => centerInside(probe, b));
    });
    const chosen = free ?? exits[0];
    ball.x = chosen.x;
    ball.y = chosen.y;
    stats.safetyPushes += 1;
  }
}

// Mueve la bola durante `dt` segundos en subpasos de como máximo `maxSubstepPx`.
export function moveBall(ball, ctx, dt) {
  const distance = Math.hypot(ball.vx, ball.vy) * dt;
  const n = Math.max(1, Math.ceil(distance / ctx.maxSubstepPx));
  const sdt = dt / n;
  const stats = { substeps: n, safetyPushes: 0 };
  for (let i = 0; i < n; i++) {
    ball.x += ball.vx * sdt;
    ball.y += ball.vy * sdt;
    resolveWalls(ball, ctx);
    resolvePaddle(ball, ctx);
    resolveBricks(ball, ctx, stats);
  }
  return stats;
}
