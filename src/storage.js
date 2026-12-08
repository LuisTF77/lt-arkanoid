// Almacenamiento en localStorage. Claves, política de importación y copias: especificación, secciones 11.
// Cada clave guarda { version, data }. Todo va en try/catch: localStorage puede fallar en modo
// privado o con la cuota llena. Un dato corrupto o de una versión futura nunca se borra al leerlo.
import { CONFIG } from './config.js';
import { STD_ID, USR_ID } from './levels/schema.js';
import { validateLevel } from './levels/validate.js';

export const KEYS = {
  levels: 'arkanoid.v1.levels',
  prefs: 'arkanoid.v1.prefs',
  hi: 'arkanoid.v1.hi',
  backup: 'arkanoid.v1.backup',
  progress: 'arkanoid.v1.progress',
  dev: 'arkanoid.v1.dev',
};
export const LIMITS = { maxLevels: 200, maxImportBytes: 2_000_000, warnAfterChanges: 5 };
const CURRENT_VERSION = 1;
const BACKUP_FORMAT = 'arkanoid-backup';
const R = CONFIG.ball.ramp;
const DEFAULT_PREFS = { volume: 0.5, muted: false, rampAfter: R.afterBounces, rampStep: R.step };

function rawGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function rawSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// Migraciones solo hacia delante. Hoy solo existe la versión 1.
function migrate(_key, _version, data) {
  return data;
}

// Lee una clave. Acepta el formato antiguo sin versión (hito 3).
function read(key, fallback) {
  const raw = rawGet(key);
  if (raw === null) return { data: fallback, ok: true };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'version' in parsed && 'data' in parsed) {
      if (parsed.version > CURRENT_VERSION) return { data: fallback, ok: false, error: 'versión más nueva' };
      return { data: migrate(key, parsed.version, parsed.data), ok: true };
    }
    return { data: parsed, ok: true };
  } catch {
    return { data: fallback, ok: false, error: 'datos corruptos' };
  }
}

function write(key, data) {
  // Si lo guardado no se puede leer, se conserva una copia antes de sobrescribir.
  const existing = read(key, null);
  if (!existing.ok) {
    const raw = rawGet(key);
    if (raw !== null && rawGet(`${key}.corrupt`) === null) rawSet(`${key}.corrupt`, raw);
  }
  return rawSet(key, JSON.stringify({ version: CURRENT_VERSION, data }));
}

const nowIso = () => new Date().toISOString();

export function newLevelId() {
  const c = globalThis.crypto;
  if (c?.randomUUID) return `usr-${c.randomUUID()}`;
  const hex = (n) => Math.floor(Math.random() * 16 ** n).toString(16).padStart(n, '0');
  return `usr-${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}

// ---------- Preferencias y récord ----------

export function getPrefs() {
  const { data } = read(KEYS.prefs, null);
  const p = data && typeof data === 'object' ? data : {};
  const num = (v, lo, hi, fallback) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
  return {
    volume: num(p.volume, 0, 1, DEFAULT_PREFS.volume),
    muted: p.muted === true,
    // Rebotes antes de acelerar (0 = nunca) y aumento de velocidad por rebote en px/s (0 = nada).
    rampAfter: Math.round(num(p.rampAfter, 0, R.maxAfterBounces, DEFAULT_PREFS.rampAfter)),
    rampStep: num(p.rampStep, 0, R.maxStep, DEFAULT_PREFS.rampStep),
  };
}

export function setPrefs(patch) {
  return write(KEYS.prefs, { ...getPrefs(), ...patch });
}

export function getHi() {
  const { data } = read(KEYS.hi, 0);
  return Number.isFinite(data) && data > 0 ? data : 0;
}

// Guarda el récord si se supera. Devuelve true si es un récord nuevo.
export function setHi(score) {
  if (!(score > getHi())) return false;
  return write(KEYS.hi, score);
}

// ---------- Progreso en los niveles fijos ----------

// Número del último nivel fijo superado (0 = ninguno). Solo crece.
export function getCleared() {
  const { data } = read(KEYS.progress, null);
  const n = data && typeof data === 'object' ? data.cleared : 0;
  return Number.isInteger(n) && n > 0 ? n : 0;
}

// Anota que se ha superado el nivel fijo número n (desde 1).
export function markCleared(n) {
  if (!Number.isInteger(n) || n <= getCleared()) return false;
  return write(KEYS.progress, { cleared: n });
}

// Un nivel fijo (desde 1) se puede jugar si se ha superado el anterior.
export function isLevelUnlocked(n) {
  return n === 1 || n <= getCleared() + 1;
}

// ---------- Modo desarrollador ----------

export function getDevMode() {
  return read(KEYS.dev, false).data === true;
}

export function setDevMode(on) {
  return write(KEYS.dev, on === true);
}

// ---------- Niveles propios ----------

function sortByCreation(list) {
  return [...list].sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

// Niveles propios válidos, ordenados por fecha de creación. Ignora lo que no valida.
export function getLevels() {
  const { data } = read(KEYS.levels, []);
  if (!Array.isArray(data)) return [];
  return sortByCreation(data.filter((l) => l && USR_ID.test(l.id ?? '') && validateLevel(l).ok));
}

function writeLevels(list) {
  return write(KEYS.levels, list);
}

export function getLevel(id) {
  return getLevels().find((l) => l.id === id) ?? null;
}

// Crea o actualiza un nivel propio. Devuelve { ok, errors }.
export function saveLevel(level) {
  const check = validateLevel(level);
  if (!check.ok) return { ok: false, errors: check.errors };
  if (!USR_ID.test(level.id)) return { ok: false, errors: ['Solo se guardan niveles usr-'] };
  const list = getLevels();
  const i = list.findIndex((l) => l.id === level.id);
  if (i < 0 && list.length >= LIMITS.maxLevels) {
    return { ok: false, errors: [`Límite de ${LIMITS.maxLevels} niveles alcanzado`] };
  }
  const copy = JSON.parse(JSON.stringify(level));
  if (i >= 0) list[i] = copy;
  else list.push(copy);
  if (!writeLevels(list)) return { ok: false, errors: ['No se pudo guardar: almacenamiento lleno o bloqueado'] };
  bumpChanges(1);
  return { ok: true, errors: [] };
}

export function deleteLevel(id) {
  const list = getLevels();
  const next = list.filter((l) => l.id !== id);
  if (next.length === list.length) return false;
  if (!writeLevels(next)) return false;
  bumpChanges(1);
  return true;
}

export function duplicateLevel(id) {
  const source = getLevel(id);
  if (!source) return { ok: false, errors: ['El nivel no existe'] };
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = newLevelId();
  copy.name = `${source.name} (copia)`.slice(0, 40);
  copy.createdAt = nowIso();
  const result = saveLevel(copy);
  return { ...result, level: result.ok ? copy : null };
}

// ---------- Copias de seguridad ----------

function readBackup() {
  const { data } = read(KEYS.backup, null);
  return {
    lastExportAt: typeof data?.lastExportAt === 'string' ? data.lastExportAt : null,
    changesSince: Number.isInteger(data?.changesSince) ? data.changesSince : 0,
  };
}

function bumpChanges(n) {
  const b = readBackup();
  write(KEYS.backup, { ...b, changesSince: b.changesSince + n });
}

export function getBackupInfo() {
  const b = readBackup();
  return { ...b, needsWarning: b.changesSince >= LIMITS.warnAfterChanges };
}

// Devuelve el objeto de la copia y marca la exportación (fecha y contador a cero).
export function exportBackup() {
  const doc = { format: BACKUP_FORMAT, version: CURRENT_VERSION, levels: getLevels() };
  write(KEYS.backup, { lastExportAt: nowIso(), changesSince: 0 });
  return doc;
}

// Importa fusionando con los niveles existentes. No cambia la fecha de "última copia".
export function importBackup(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length > LIMITS.maxImportBytes) {
    return { ok: false, error: 'El archivo está vacío o es demasiado grande' };
  }
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido' };
  }
  if (!doc || doc.format !== BACKUP_FORMAT || !Array.isArray(doc.levels)) {
    return { ok: false, error: 'No es una copia de seguridad de Arkanoid' };
  }
  if (doc.version > CURRENT_VERSION) return { ok: false, error: 'La copia se creó con una versión más nueva' };

  const list = getLevels();
  const ids = new Set(list.map((l) => l.id));
  const skipped = [];
  let added = 0;
  for (const raw of doc.levels) {
    const name = typeof raw?.name === 'string' ? raw.name : '(sin nombre)';
    if (!raw || typeof raw !== 'object') {
      skipped.push({ name, reasons: ['No es un nivel'] });
      continue;
    }
    if (list.length >= LIMITS.maxLevels) {
      skipped.push({ name, reasons: [`Límite de ${LIMITS.maxLevels} niveles alcanzado`] });
      continue;
    }
    const level = JSON.parse(JSON.stringify(raw));
    // Un id repetido, de nivel fijo o inválido se sustituye por uno nuevo.
    if (typeof level.id !== 'string' || !USR_ID.test(level.id) || ids.has(level.id) || STD_ID.test(level.id)) {
      level.id = newLevelId();
    }
    if (typeof level.createdAt !== 'string') level.createdAt = nowIso();
    const check = validateLevel(level);
    if (!check.ok) {
      skipped.push({ name, reasons: check.errors });
      continue;
    }
    ids.add(level.id);
    list.push(level);
    added += 1;
  }
  if (added > 0) {
    if (!writeLevels(list)) return { ok: false, error: 'No se pudo guardar: almacenamiento lleno o bloqueado' };
    bumpChanges(1);
  }
  return { ok: true, added, skipped };
}
