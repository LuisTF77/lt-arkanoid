import { COLS, DESTRUCTIBLE_CODES, GOLD, ROWS } from '../levels/schema.js';
import { validateLevel } from '../levels/validate.js';
import * as storage from '../storage.js';
import { BRICK_TOOLS, CAPSULE_TOOLS, ERASER } from './palette.js';
import { drawUnbreakableMark } from '../sprites.js';

const MAX_UNDO = 50;
const PLACEHOLDER_ID = 'usr-00000000-0000-4000-8000-000000000000';

function blankDraft() {
  return {
    id: null,
    name: '',
    createdAt: null,
    cells: Array.from({ length: ROWS }, () => new Array(COLS).fill('.')),
    capsules: {},
    enemies: { gates: [3, 9], maxEnemies: 0, types: ['cono', 'orbe'] },
  };
}

function draftFromLevel(level) {
  return {
    id: level.id,
    name: level.name,
    createdAt: level.createdAt ?? null,
    cells: level.cells.map((row) => row.split('')),
    capsules: { ...(level.capsules ?? {}) },
    enemies: JSON.parse(JSON.stringify(level.enemies ?? blankDraft().enemies)),
  };
}

function levelFromDraft(d) {
  return {
    version: 1,
    id: d.id ?? PLACEHOLDER_ID,
    name: d.name.trim() || 'Sin nombre',
    createdAt: d.createdAt ?? new Date().toISOString(),
    cols: COLS,
    rows: ROWS,
    cells: d.cells.map((r) => r.join('')),
    capsules: { ...d.capsules },
    enemies: JSON.parse(JSON.stringify(d.enemies)),
    objective: 'clear',
  };
}

// Editor de niveles: rejilla de 13 x 18, paleta, deshacer, guardar y probar.
// Funciona con ratón y con el dedo (se pinta arrastrando).
export function createEditor({ ui, startTest, exit }) {
  const $ = (id) => document.getElementById(id);
  const root = $('editor');
  const canvas = $('ed-grid');
  const ctx = canvas.getContext('2d');
  const status = $('ed-status');

  let draft = blankDraft();
  let tool = BRICK_TOOLS[0];
  let undoStack = [];
  let dirty = false;
  let painting = false;
  let lastCell = '';
  let dpr = 1;

  // ---------- Estado ----------

  const snapshot = () => JSON.stringify({ n: draft.name, c: draft.cells, k: draft.capsules, e: draft.enemies });
  const restore = (s) => {
    const o = JSON.parse(s);
    draft.name = o.n;
    draft.cells = o.c;
    draft.capsules = o.k;
    draft.enemies = o.e;
  };
  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }
  function markDirty() {
    dirty = true;
  }

  function say(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? '#ff8a8a' : '#9fe8a8';
  }

  function counts() {
    let bricks = 0;
    for (const row of draft.cells) for (const ch of row) if (ch !== '.') bricks += 1;
    return `${bricks} ladrillos, ${Object.keys(draft.capsules).length} cápsulas`;
  }

  // ---------- Dibujo ----------

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(200, Math.min(520, window.innerWidth - 16));
    const cssH = (cssW * (ROWS * 8)) / (COLS * 16);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    draw();
  }

  function colorOf(code) {
    return BRICK_TOOLS.find((t) => t.code === code)?.color ?? '#ffffff';
  }

  function draw() {
    const w = canvas.width / COLS;
    const h = canvas.height / ROWS;
    ctx.fillStyle = '#0b0f1f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // La última fila es la zona de la pala: se marca para que se vea.
    ctx.fillStyle = 'rgba(90,169,255,0.10)';
    ctx.fillRect(0, (ROWS - 1) * h, canvas.width, h);
    ctx.strokeStyle = 'rgba(127,141,179,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= COLS; c++) {
      ctx.moveTo(c * w, 0);
      ctx.lineTo(c * w, canvas.height);
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.moveTo(0, r * h);
      ctx.lineTo(canvas.width, r * h);
    }
    ctx.stroke();

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const code = draft.cells[r][c];
        if (code === '.') continue;
        const x = c * w;
        const y = r * h;
        ctx.fillStyle = colorOf(code);
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 2, y + 2, w - 4, Math.max(1, h * 0.12));
        if (code === GOLD) drawUnbreakableMark(ctx, x, y, w, h);
        const cap = draft.capsules[`${r},${c}`];
        if (cap) {
          ctx.fillStyle = '#0b0f1f';
          ctx.font = `bold ${Math.floor(h * 0.8)}px "Courier New", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cap, x + w / 2, y + h / 2 + 1);
        }
      }
    }
    // Compuertas de enemigos en la fila superior.
    if (draft.enemies.maxEnemies > 0) {
      ctx.fillStyle = '#ff9f43';
      for (const g of draft.enemies.gates) {
        ctx.beginPath();
        ctx.moveTo(g * w + w / 2, h * 0.9);
        ctx.lineTo(g * w + w * 0.2, h * 0.1);
        ctx.lineTo(g * w + w * 0.8, h * 0.1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // ---------- Pintar ----------

  function cellAt(e) {
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
    return { r, c };
  }

  function apply(cell) {
    const { r, c } = cell;
    const key = `${r},${c}`;
    if (tool.kind === 'brick') {
      draft.cells[r][c] = tool.code;
      // Un dorado no puede llevar cápsula.
      if (tool.code === 'G') delete draft.capsules[key];
    } else if (tool.kind === 'erase') {
      draft.cells[r][c] = '.';
      delete draft.capsules[key];
    } else if (tool.kind === 'capsule') {
      if (!DESTRUCTIBLE_CODES.includes(draft.cells[r][c])) {
        say('Las cápsulas solo van sobre ladrillos destruibles', true);
        return;
      }
      if (draft.capsules[key] === tool.code) delete draft.capsules[key];
      else draft.capsules[key] = tool.code;
    }
    markDirty();
  }

  canvas.addEventListener('pointerdown', (e) => {
    const cell = cellAt(e);
    if (!cell) return;
    canvas.setPointerCapture?.(e.pointerId);
    pushUndo();
    painting = true;
    lastCell = `${cell.r},${cell.c}`;
    apply(cell);
    draw();
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!painting || tool.kind === 'capsule') return;
    const cell = cellAt(e);
    if (!cell) return;
    const k = `${cell.r},${cell.c}`;
    if (k === lastCell) return;
    lastCell = k;
    apply(cell);
    draw();
  });
  const stop = () => {
    if (painting) say(counts());
    painting = false;
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  // ---------- Paleta y controles ----------

  const paletteEl = $('ed-palette');
  function buildPalette() {
    paletteEl.textContent = '';
    for (const t of [...BRICK_TOOLS, ERASER, ...CAPSULE_TOOLS]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tool';
      b.title = t.label;
      b.setAttribute('aria-label', t.label);
      b.style.background = t.color;
      b.textContent = t.kind === 'capsule' ? t.code : t.kind === 'erase' ? '✕' : '';
      if (t.kind === 'brick' && t.code === GOLD) {
        // El botón del dorado lleva la misma marca que el ladrillo indestructible.
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 32;
        const x = c.getContext('2d');
        x.fillStyle = t.color;
        x.fillRect(0, 0, 64, 32);
        drawUnbreakableMark(x, 0, 0, 64, 32);
        b.style.backgroundImage = `url(${c.toDataURL()})`;
        b.style.backgroundSize = '100% 50%';
        b.style.backgroundPosition = 'center';
        b.style.backgroundRepeat = 'no-repeat';
      }
      b.addEventListener('click', () => {
        tool = t;
        for (const el of paletteEl.children) el.classList.toggle('active', el === b);
        say(t.label);
      });
      if (t === tool) b.classList.add('active');
      paletteEl.appendChild(b);
    }
  }

  function syncEnemyControls() {
    $('ed-max').value = String(draft.enemies.maxEnemies);
    $('ed-g1').value = String(draft.enemies.gates[0]);
    $('ed-g2').value = String(draft.enemies.gates[1]);
    $('ed-name').value = draft.name;
  }

  const clampGate = (v) => Math.min(COLS - 1, Math.max(0, Number.parseInt(v, 10) || 0));
  $('ed-max').addEventListener('change', (e) => {
    pushUndo();
    draft.enemies.maxEnemies = Number(e.target.value);
    markDirty();
    draw();
  });
  for (const [id, i] of [['ed-g1', 0], ['ed-g2', 1]]) {
    $(id).addEventListener('change', (e) => {
      pushUndo();
      draft.enemies.gates[i] = clampGate(e.target.value);
      e.target.value = String(draft.enemies.gates[i]);
      markDirty();
      draw();
    });
  }
  $('ed-name').addEventListener('input', (e) => {
    draft.name = e.target.value;
    markDirty();
  });

  function confirmDiscard() {
    return !dirty || window.confirm('Hay cambios sin guardar. ¿Descartarlos?');
  }

  function load(level) {
    draft = draftFromLevel(level);
    undoStack = [];
    dirty = false;
    syncEnemyControls();
    say(`Editando «${draft.name}»`);
    draw();
  }

  function fresh() {
    draft = blankDraft();
    undoStack = [];
    dirty = false;
    syncEnemyControls();
    say('Nivel nuevo');
    draw();
  }

  function validated() {
    const level = levelFromDraft(draft);
    const check = validateLevel(level);
    if (!check.ok) {
      say(check.errors.join(' · '), true);
      return null;
    }
    return level;
  }

  $('ed-new').addEventListener('click', () => {
    if (confirmDiscard()) fresh();
  });
  $('ed-undo').addEventListener('click', undo);
  $('ed-save').addEventListener('click', () => {
    const level = validated();
    if (!level) return;
    if (!draft.id) {
      draft.id = storage.newLevelId();
      draft.createdAt = new Date().toISOString();
      level.id = draft.id;
      level.createdAt = draft.createdAt;
    }
    const result = storage.saveLevel(level);
    if (!result.ok) {
      say(result.errors.join(' · '), true);
      return;
    }
    dirty = false;
    say(`Guardado «${level.name}». ${counts()}`);
    ui.refresh();
  });
  $('ed-test').addEventListener('click', () => {
    const level = validated();
    if (level) startTest(level);
  });
  $('ed-dup').addEventListener('click', () => {
    if (!draft.id || !storage.getLevel(draft.id)) {
      say('Guarda el nivel antes de duplicarlo', true);
      return;
    }
    if (!confirmDiscard()) return;
    const result = storage.duplicateLevel(draft.id);
    if (!result.ok) {
      say(result.errors.join(' · '), true);
      return;
    }
    load(result.level);
    say(`Duplicado como «${result.level.name}»`);
    ui.refresh();
  });
  $('ed-del').addEventListener('click', () => {
    if (!draft.id || !storage.getLevel(draft.id)) {
      say('Este nivel no está guardado', true);
      return;
    }
    if (!window.confirm(`¿Borrar «${draft.name}»? No se puede deshacer.`)) return;
    storage.deleteLevel(draft.id);
    fresh();
    say('Nivel borrado');
    ui.refresh();
  });
  $('ed-mine').addEventListener('click', () => ui.openMyLevels());
  $('ed-export').addEventListener('click', () => ui.exportBackup());
  $('ed-import').addEventListener('click', () => ui.importFile());
  $('ed-exit').addEventListener('click', () => {
    if (confirmDiscard()) exit();
  });

  function undo() {
    const s = undoStack.pop();
    if (!s) {
      say('No hay nada que deshacer');
      return;
    }
    restore(s);
    syncEnemyControls();
    markDirty();
    say(`Deshecho. ${counts()}`);
    draw();
  }

  window.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      undo();
      e.preventDefault();
    }
  });
  window.addEventListener('resize', () => {
    if (!root.hidden) resize();
  });

  buildPalette();

  return {
    // level: abre ese nivel. Sin argumento: continúa con el borrador actual.
    open(level) {
      root.hidden = false;
      if (level) load(level);
      else {
        syncEnemyControls();
        say(counts());
      }
      resize();
    },
    close() {
      root.hidden = true;
    },
    get dirty() {
      return dirty;
    },
  };
}
