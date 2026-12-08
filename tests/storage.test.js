import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

// localStorage simulado, con opción de cuota llena.
let store;
let full = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  writable: true,
  value: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      if (full) throw new Error('QuotaExceededError');
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
  },
});

const storage = await import('../src/storage.js');
const { KEYS, LIMITS } = storage;

const EMPTY = '.............';

function makeLevel(overrides = {}) {
  const cells = new Array(18).fill(EMPTY);
  cells[5] = '.wwww........';
  return {
    version: 1,
    id: storage.newLevelId(),
    name: 'Mi nivel',
    createdAt: '2026-11-28T10:00:00.000Z',
    cols: 13,
    rows: 18,
    cells,
    capsules: { '5,2': 'L' },
    enemies: { gates: [3, 9], maxEnemies: 1, types: ['cono'] },
    objective: 'clear',
    ...overrides,
  };
}

beforeEach(() => {
  store = {};
  full = false;
});

test('guardar y leer niveles, ordenados por fecha de creación', () => {
  const b = makeLevel({ name: 'B', createdAt: '2026-11-28T12:00:00.000Z' });
  const a = makeLevel({ name: 'A', createdAt: '2026-11-28T09:00:00.000Z' });
  assert.equal(storage.saveLevel(b).ok, true);
  assert.equal(storage.saveLevel(a).ok, true);
  assert.deepEqual(storage.getLevels().map((l) => l.name), ['A', 'B']);
});

test('guardar un nivel existente lo actualiza sin duplicarlo', () => {
  const l = makeLevel();
  storage.saveLevel(l);
  storage.saveLevel({ ...l, name: 'Nuevo nombre' });
  const all = storage.getLevels();
  assert.equal(all.length, 1);
  assert.equal(all[0].name, 'Nuevo nombre');
});

test('rechaza niveles inválidos y niveles fijos', () => {
  assert.equal(storage.saveLevel(makeLevel({ cols: 5 })).ok, false);
  assert.equal(storage.saveLevel(makeLevel({ id: 'std-01', createdAt: undefined })).ok, false);
  assert.equal(storage.getLevels().length, 0);
});

test('borrar y duplicar', () => {
  const l = makeLevel();
  storage.saveLevel(l);
  const dup = storage.duplicateLevel(l.id);
  assert.equal(dup.ok, true);
  assert.notEqual(dup.level.id, l.id);
  assert.match(dup.level.name, /copia/);
  assert.equal(storage.getLevels().length, 2);
  assert.equal(storage.deleteLevel(l.id), true);
  assert.equal(storage.deleteLevel(l.id), false);
  assert.equal(storage.getLevels().length, 1);
});

test('aviso de copia tras 5 cambios y exportar lo pone a cero', () => {
  for (let i = 0; i < LIMITS.warnAfterChanges - 1; i++) storage.saveLevel(makeLevel());
  assert.equal(storage.getBackupInfo().needsWarning, false);
  storage.saveLevel(makeLevel());
  assert.equal(storage.getBackupInfo().needsWarning, true);
  const doc = storage.exportBackup();
  assert.equal(doc.format, 'arkanoid-backup');
  assert.equal(doc.levels.length, 5);
  const info = storage.getBackupInfo();
  assert.equal(info.changesSince, 0);
  assert.equal(info.needsWarning, false);
  assert.ok(info.lastExportAt);
});

test('exportar e importar en otro almacenamiento conserva los niveles', () => {
  const l = makeLevel({ name: 'Viajero' });
  storage.saveLevel(l);
  const text = JSON.stringify(storage.exportBackup());
  store = {};
  const result = storage.importBackup(text);
  assert.equal(result.ok, true);
  assert.equal(result.added, 1);
  assert.equal(storage.getLevels()[0].name, 'Viajero');
  assert.equal(storage.getLevels()[0].id, l.id);
});

test('importar fusiona: un id repetido recibe un id nuevo', () => {
  const l = makeLevel();
  storage.saveLevel(l);
  const text = JSON.stringify({ format: 'arkanoid-backup', version: 1, levels: [l] });
  const result = storage.importBackup(text);
  assert.equal(result.added, 1);
  const all = storage.getLevels();
  assert.equal(all.length, 2);
  assert.notEqual(all[0].id, all[1].id);
});

test('importar omite los niveles inválidos y los lista', () => {
  const good = makeLevel({ name: 'Bueno' });
  const bad = makeLevel({ name: 'Malo', cells: ['x'] });
  const boss = makeLevel({ name: 'Jefe', objective: 'boss' });
  const text = JSON.stringify({ format: 'arkanoid-backup', version: 1, levels: [good, bad, boss, 5] });
  const result = storage.importBackup(text);
  assert.equal(result.ok, true);
  assert.equal(result.added, 1);
  assert.equal(result.skipped.length, 3);
  assert.deepEqual(result.skipped.map((s) => s.name).slice(0, 2), ['Malo', 'Jefe']);
});

test('importar convierte los ids de niveles fijos en ids propios', () => {
  const l = makeLevel({ id: 'std-05' });
  const result = storage.importBackup(JSON.stringify({ format: 'arkanoid-backup', version: 1, levels: [l] }));
  assert.equal(result.added, 1);
  assert.match(storage.getLevels()[0].id, /^usr-/);
});

test('importar no cambia la fecha de última copia', () => {
  storage.saveLevel(makeLevel());
  storage.exportBackup();
  const before = storage.getBackupInfo().lastExportAt;
  storage.importBackup(JSON.stringify({ format: 'arkanoid-backup', version: 1, levels: [makeLevel()] }));
  assert.equal(storage.getBackupInfo().lastExportAt, before);
  assert.equal(storage.getBackupInfo().changesSince, 1);
});

test('importar rechaza archivos que no son copias, corruptos, vacíos o enormes', () => {
  assert.equal(storage.importBackup('esto no es json').ok, false);
  assert.equal(storage.importBackup('{}').ok, false);
  assert.equal(storage.importBackup('').ok, false);
  assert.equal(storage.importBackup(JSON.stringify({ format: 'otra-cosa', levels: [] })).ok, false);
  assert.equal(storage.importBackup(JSON.stringify({ format: 'arkanoid-backup', version: 99, levels: [] })).ok, false);
  assert.equal(storage.importBackup('x'.repeat(LIMITS.maxImportBytes + 1)).ok, false);
  assert.equal(storage.getLevels().length, 0);
});

test('cuota llena: guardar falla con un mensaje y no pierde lo anterior', () => {
  const a = makeLevel({ name: 'A' });
  storage.saveLevel(a);
  full = true;
  const result = storage.saveLevel(makeLevel({ name: 'B' }));
  assert.equal(result.ok, false);
  assert.match(result.errors[0], /almacenamiento/);
  full = false;
  assert.deepEqual(storage.getLevels().map((l) => l.name), ['A']);
});

test('cuota llena al importar: informa del error', () => {
  full = true;
  const result = storage.importBackup(JSON.stringify({ format: 'arkanoid-backup', version: 1, levels: [makeLevel()] }));
  assert.equal(result.ok, false);
});

test('un dato corrupto no rompe la lectura y se conserva una copia al sobrescribir', () => {
  store[KEYS.levels] = '{esto está roto';
  assert.deepEqual(storage.getLevels(), []);
  assert.equal(store[KEYS.levels], '{esto está roto', 'leer no borra');
  storage.saveLevel(makeLevel());
  assert.equal(store[`${KEYS.levels}.corrupt`], '{esto está roto');
  assert.equal(storage.getLevels().length, 1);
});

test('un dato de una versión futura no se lee ni se pierde', () => {
  store[KEYS.levels] = JSON.stringify({ version: 99, data: [makeLevel()] });
  assert.deepEqual(storage.getLevels(), []);
  storage.saveLevel(makeLevel());
  assert.ok(store[`${KEYS.levels}.corrupt`]);
});

test('el límite de niveles propios se respeta', () => {
  const many = Array.from({ length: LIMITS.maxLevels }, () => makeLevel());
  store[KEYS.levels] = JSON.stringify({ version: 1, data: many });
  assert.equal(storage.saveLevel(makeLevel()).ok, false);
});

test('preferencias: formato antiguo sin versión y valores por defecto', () => {
  assert.deepEqual(storage.getPrefs(), { volume: 0.5, muted: false, rampAfter: 200, rampStep: 1 });
  store[KEYS.prefs] = JSON.stringify({ volume: 0.2, muted: true });
  assert.deepEqual(storage.getPrefs(), { volume: 0.2, muted: true, rampAfter: 200, rampStep: 1 });
  storage.setPrefs({ muted: false });
  assert.deepEqual(storage.getPrefs(), { volume: 0.2, muted: false, rampAfter: 200, rampStep: 1 });
  assert.equal(JSON.parse(store[KEYS.prefs]).version, 1);
});

test('preferencias de aceleración: se guardan, se acotan y los valores inválidos vuelven al defecto', () => {
  storage.setPrefs({ rampAfter: 350, rampStep: 2.5 });
  assert.deepEqual([storage.getPrefs().rampAfter, storage.getPrefs().rampStep], [350, 2.5]);
  storage.setPrefs({ rampAfter: 0, rampStep: 0 });
  assert.deepEqual([storage.getPrefs().rampAfter, storage.getPrefs().rampStep], [0, 0]);
  storage.setPrefs({ rampAfter: 999999, rampStep: 999 });
  assert.deepEqual([storage.getPrefs().rampAfter, storage.getPrefs().rampStep], [5000, 20]);
  storage.setPrefs({ rampAfter: -5, rampStep: -1 });
  assert.deepEqual([storage.getPrefs().rampAfter, storage.getPrefs().rampStep], [0, 0]);
  store[KEYS.prefs] = JSON.stringify({ version: 1, data: { rampAfter: 'mucho', rampStep: null } });
  assert.deepEqual([storage.getPrefs().rampAfter, storage.getPrefs().rampStep], [200, 1]);
});

test('récord: solo sube', () => {
  assert.equal(storage.getHi(), 0);
  assert.equal(storage.setHi(500), true);
  assert.equal(storage.setHi(300), false);
  assert.equal(storage.getHi(), 500);
});

test('sin localStorage disponible nada lanza', () => {
  const saved = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: {
      getItem() {
        throw new Error('bloqueado');
      },
      setItem() {
        throw new Error('bloqueado');
      },
    },
  });
  try {
    assert.deepEqual(storage.getLevels(), []);
    assert.equal(storage.saveLevel(makeLevel()).ok, false);
    assert.equal(storage.getHi(), 0);
    assert.equal(storage.getPrefs().volume, 0.5);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: saved });
  }
});

test('progreso: solo se abren los niveles superados y el siguiente', () => {
  assert.equal(storage.getCleared(), 0);
  assert.equal(storage.isLevelUnlocked(1), true);
  assert.equal(storage.isLevelUnlocked(2), false);
  storage.markCleared(1);
  assert.equal(storage.isLevelUnlocked(2), true);
  assert.equal(storage.isLevelUnlocked(3), false);
  storage.markCleared(3);
  storage.markCleared(2); // no retrocede
  assert.equal(storage.getCleared(), 3);
  assert.equal(storage.isLevelUnlocked(4), true);
  assert.equal(storage.isLevelUnlocked(5), false);
});

test('modo desarrollador: se guarda y se quita', () => {
  assert.equal(storage.getDevMode(), false);
  storage.setDevMode(true);
  assert.equal(storage.getDevMode(), true);
  storage.setDevMode(false);
  assert.equal(storage.getDevMode(), false);
});
