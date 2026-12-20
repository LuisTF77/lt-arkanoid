import {
  CAPSULE_CODES,
  CELL_CODES,
  COLS,
  DESTRUCTIBLE_CODES,
  ENEMY_TYPES,
  GOLD,
  LEVEL_VERSION,
  OBJECTIVES,
  ROWS,
  BOSS_LEVEL_IDS,
  STD_ID,
  USR_ID,
} from './schema.js';

// Devuelve { ok, errors }. No lanza excepciones con datos mal formados.
export function validateLevel(level) {
  const errors = [];
  const fail = (msg) => errors.push(msg);

  if (!level || typeof level !== 'object') return { ok: false, errors: ['El nivel no es un objeto'] };

  if (level.version !== LEVEL_VERSION) fail(`version debe ser ${LEVEL_VERSION}`);
  const isStd = typeof level.id === 'string' && STD_ID.test(level.id);
  const isUsr = typeof level.id === 'string' && USR_ID.test(level.id);
  if (!isStd && !isUsr) fail('id inválido: use std-01..std-40 o usr-<uuid>');
  if (typeof level.name !== 'string' || level.name.length === 0 || level.name.length > 40) {
    fail('name debe ser un texto de 1 a 40 caracteres');
  }
  if (isUsr && typeof level.createdAt !== 'string') fail('los niveles usr- necesitan createdAt');
  if (level.cols !== COLS || level.rows !== ROWS) fail(`la rejilla debe ser ${COLS} x ${ROWS}`);

  if (!OBJECTIVES.includes(level.objective)) fail('objective debe ser clear o boss');
  if (level.objective === 'boss' && !BOSS_LEVEL_IDS.includes(level.id)) fail('solo std-20 y std-40 pueden tener el objetivo boss');

  const cells = level.cells;
  let cellsOk = Array.isArray(cells) && cells.length === ROWS;
  if (!cellsOk) fail(`cells debe tener ${ROWS} filas`);
  if (cellsOk) {
    cells.forEach((row, r) => {
      if (typeof row !== 'string' || row.length !== COLS) {
        fail(`la fila ${r} debe tener ${COLS} caracteres`);
        cellsOk = false;
        return;
      }
      for (const ch of row) {
        if (!CELL_CODES.includes(ch)) {
          fail(`código de celda desconocido "${ch}" en la fila ${r}`);
          cellsOk = false;
          break;
        }
      }
    });
  }

  if (cellsOk) {
    let destructible = 0;
    for (const row of cells) for (const ch of row) if (DESTRUCTIBLE_CODES.includes(ch)) destructible++;
    if (level.objective !== 'boss' && destructible === 0) fail('el nivel necesita al menos un ladrillo destruible');

    const unreachable = findUnreachable(cells);
    if (level.objective !== 'boss' && unreachable.length > 0) {
      fail(`ladrillos inalcanzables: ${unreachable.map(([r, c]) => `${r},${c}`).join(' ')}`);
    }

    if (level.capsules !== undefined) {
      if (typeof level.capsules !== 'object' || level.capsules === null || Array.isArray(level.capsules)) {
        fail('capsules debe ser un objeto');
      } else {
        for (const [key, code] of Object.entries(level.capsules)) {
          const m = /^(\d+),(\d+)$/.exec(key);
          if (!m) {
            fail(`clave de cápsula inválida "${key}"`);
            continue;
          }
          const r = Number(m[1]);
          const c = Number(m[2]);
          if (r >= ROWS || c >= COLS || !DESTRUCTIBLE_CODES.includes(cells[r][c])) {
            fail(`la cápsula en ${key} no está sobre un ladrillo destruible`);
          }
          if (!CAPSULE_CODES.includes(code)) fail(`código de cápsula desconocido "${code}" en ${key}`);
        }
      }
    }
  }

  const e = level.enemies;
  if (e !== undefined) {
    if (!e || typeof e !== 'object') {
      fail('enemies debe ser un objeto');
    } else {
      if (!Number.isInteger(e.maxEnemies) || e.maxEnemies < 0 || e.maxEnemies > 3) fail('maxEnemies debe ser de 0 a 3');
      if (!Array.isArray(e.gates) || e.gates.length !== 2 || e.gates.some((g) => !Number.isInteger(g) || g < 0 || g >= COLS)) {
        fail('gates debe tener dos columnas válidas');
      }
      if (!Array.isArray(e.types) || e.types.some((t) => !ENEMY_TYPES.includes(t))) fail('types contiene un tipo desconocido');
    }
  }

  return { ok: errors.length === 0, errors };
}

// Un ladrillo destructible es alcanzable si hay un camino hasta él que no pasa
// por ladrillos dorados. Los ladrillos de color y plateados se pueden destruir,
// así que no bloquean el camino. El recorrido parte de las celdas de la última
// fila que no son doradas y avanza en 4 direcciones.
export function findUnreachable(cells) {
  const reach = Array.from({ length: ROWS }, () => new Array(COLS).fill(false));
  const stack = [];
  for (let c = 0; c < COLS; c++) {
    if (cells[ROWS - 1][c] !== GOLD) {
      reach[ROWS - 1][c] = true;
      stack.push([ROWS - 1, c]);
    }
  }
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (reach[nr][nc] || cells[nr][nc] === GOLD) continue;
      reach[nr][nc] = true;
      stack.push([nr, nc]);
    }
  }
  const out = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (DESTRUCTIBLE_CODES.includes(cells[r][c]) && !reach[r][c]) out.push([r, c]);
    }
  }
  return out;
}
