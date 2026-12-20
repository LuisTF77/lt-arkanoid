import { CONFIG } from '../config.js';

const G = CONFIG.grid;

// Colores: 1 golpe y puntos propios. Plateado: varios golpes. Dorado: indestructible.
export const BRICK_TYPES = {
  w: { points: 50 },
  o: { points: 60 },
  c: { points: 70 },
  g: { points: 80 },
  r: { points: 90 },
  b: { points: 100 },
  m: { points: 110 },
  y: { points: 120 },
  s: { silver: true },
  G: { gold: true },
};

export function silverHits(levelNumber) {
  if (levelNumber <= 7) return 2;
  if (levelNumber <= 15) return 3;
  if (levelNumber <= 30) return 4;
  return 5;
}

export function createBricks(level, levelNumber = 1) {
  const list = [];
  const cells = new Array(level.cols * level.rows).fill(null);
  let remaining = 0;
  level.cells.forEach((rowText, row) => {
    for (let col = 0; col < level.cols; col++) {
      const code = rowText[col];
      if (code === '.') continue;
      const type = BRICK_TYPES[code];
      const destructible = !type.gold;
      const brick = {
        col,
        row,
        x: G.x + col * G.brickW,
        y: G.y + row * G.brickH,
        w: G.brickW,
        h: G.brickH,
        code,
        alive: true,
        destructible,
        hitsLeft: !destructible ? Infinity : type.silver ? silverHits(levelNumber) : 1,
        points: type.silver ? 50 * levelNumber : (type.points ?? 0),
        capsule: level.capsules?.[`${row},${col}`] ?? null,
      };
      list.push(brick);
      cells[row * level.cols + col] = brick;
      if (destructible) remaining++;
    }
  });
  return {
    list,
    remaining,
    grid: { cells, cols: level.cols, rows: level.rows, x: G.x, y: G.y, bw: G.brickW, bh: G.brickH },
  };
}

// Aplica un golpe. Devuelve si el ladrillo se destruyó y los puntos concedidos.
export function hitBrick(bricks, brick) {
  if (!brick.alive || !brick.destructible) return { destroyed: false, points: 0 };
  brick.hitsLeft -= 1;
  if (brick.hitsLeft > 0) return { destroyed: false, points: 0 };
  brick.alive = false;
  bricks.grid.cells[brick.row * bricks.grid.cols + brick.col] = null;
  bricks.remaining -= 1;
  return { destroyed: true, points: brick.points };
}
