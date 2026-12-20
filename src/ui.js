import { CONFIG } from './config.js';
import { STD_LEVELS } from './levels/std-levels.js';
import * as storage from './storage.js';

// Interfaz en el DOM: botones del menú, «Mis niveles», aviso de copia, importar y exportar.
export function createUi({ scenes }) {
  const $ = (id) => document.getElementById(id);
  const toastEl = $('toast');
  const panel = $('mylevels');
  const list = $('ml-list');
  const fileInput = $('file-import');
  let toastTimer = 0;

  function toast(message, ms = 5000) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, ms);
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function refreshBackupNote() {
    const info = storage.getBackupInfo();
    const note = $('backup-note');
    const last = info.lastExportAt ? `Última copia: ${formatDate(info.lastExportAt)}.` : 'Aún no has exportado ninguna copia.';
    note.textContent = info.needsWarning
      ? `Tienes ${info.changesSince} cambios sin copia de seguridad. Exporta una copia. ${last}`
      : last;
    note.classList.toggle('warn', info.needsWarning);
  }

  function renderMyLevels() {
    list.textContent = '';
    const levels = storage.getLevels();
    if (levels.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'Todavía no tienes niveles propios. Crea uno en el editor.';
      list.appendChild(p);
      return;
    }
    for (const level of levels) {
      const row = document.createElement('div');
      row.className = 'ml-row';
      const name = document.createElement('div');
      name.className = 'ml-name';
      name.textContent = level.name;
      const date = document.createElement('small');
      date.textContent = formatDate(level.createdAt);
      name.appendChild(date);
      row.appendChild(name);
      const actions = [
        ['Jugar', () => {
          closeMyLevels();
          scenes.go('game', { mode: 'custom', levels: [level], index: 0, score: 0, lives: 3 });
        }],
        ['Editar', () => {
          closeMyLevels();
          scenes.go('editor', { level });
        }],
        ['Duplicar', () => {
          const result = storage.duplicateLevel(level.id);
          if (!result.ok) toast(result.errors.join(' · '));
          renderMyLevels();
          refreshBackupNote();
        }],
        ['Borrar', () => {
          if (!window.confirm(`¿Borrar «${level.name}»? No se puede deshacer.`)) return;
          storage.deleteLevel(level.id);
          renderMyLevels();
          refreshBackupNote();
        }],
      ];
      for (const [label, fn] of actions) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', fn);
        row.appendChild(b);
      }
      list.appendChild(row);
    }
  }

  function openMyLevels() {
    renderMyLevels();
    panel.hidden = false;
  }
  function closeMyLevels() {
    panel.hidden = true;
  }
  $('ml-close').addEventListener('click', closeMyLevels);

  function exportBackup() {
    const doc = storage.exportBackup();
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arkanoid-niveles-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    refreshBackupNote();
    toast(`Copia exportada con ${doc.levels.length} niveles.`);
  }

  function importFile() {
    fileInput.value = '';
    fileInput.click();
  }
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > storage.LIMITS.maxImportBytes) {
      toast('El archivo es demasiado grande.');
      return;
    }
    const result = storage.importBackup(await file.text());
    if (!result.ok) {
      toast(`No se pudo importar: ${result.error}`);
      return;
    }
    const skipped = result.skipped.length
      ? ` Omitidos ${result.skipped.length}: ${result.skipped.map((s) => `«${s.name}» (${s.reasons[0]})`).join('; ')}.`
      : '';
    toast(`Importados ${result.added} niveles.${skipped}`, 10000);
    refreshBackupNote();
    if (!panel.hidden) renderMyLevels();
  });

  // Ajustes: aceleración de la bola por rebotes.
  const settings = $('settings');
  const afterInput = $('set-after');
  const stepInput = $('set-step');
  const R = CONFIG.ball.ramp;

  function paintSettings() {
    const p = storage.getPrefs();
    afterInput.value = String(p.rampAfter);
    stepInput.value = String(p.rampStep);
    $('set-summary').textContent =
      p.rampAfter > 0 && p.rampStep > 0
        ? `Tras ${p.rampAfter} rebotes, la bola gana ${p.rampStep} px/s en cada rebote, hasta ${R.maxSpeed} px/s.`
        : 'La bola no acelerará por los rebotes.';
  }
  function saveSettings() {
    const after = Number.parseInt(afterInput.value, 10);
    const step = Number.parseFloat(stepInput.value);
    // Un campo vacío o inválido vuelve al valor por defecto; el almacenamiento acota los límites.
    storage.setPrefs({
      rampAfter: Number.isFinite(after) ? after : R.afterBounces,
      rampStep: Number.isFinite(step) ? step : R.step,
    });
    paintSettings();
  }
  afterInput.addEventListener('change', saveSettings);
  stepInput.addEventListener('change', saveSettings);
  $('btn-settings').addEventListener('click', () => {
    paintSettings();
    settings.hidden = false;
  });
  $('set-close').addEventListener('click', () => {
    saveSettings();
    settings.hidden = true;
  });
  $('set-reset').addEventListener('click', () => {
    storage.setPrefs({ rampAfter: R.afterBounces, rampStep: R.step });
    paintSettings();
  });

  // Pantalla de niveles: un botón por nivel fijo. Se pueden jugar los superados y el
  // siguiente pendiente; en modo desarrollador, todos.
  const levelsPanel = $('levels');
  const levelsGrid = $('lv-grid');
  function renderLevels() {
    levelsGrid.textContent = '';
    const cleared = storage.getCleared();
    const dev = storage.getDevMode();
    for (let n = 1; n <= STD_LEVELS.length; n += 1) {
      const b = document.createElement('button');
      b.type = 'button';
      const open = dev || storage.isLevelUnlocked(n);
      const boss = STD_LEVELS[n - 1].objective === 'boss';
      b.textContent = open ? String(n) : '\u{1F512}';
      b.disabled = !open;
      if (n <= cleared) b.classList.add('done');
      if (boss) b.classList.add('boss');
      b.setAttribute('aria-label', `Nivel ${n}${boss ? ' (jefe)' : ''}${open ? '' : ', bloqueado'}`);
      b.addEventListener('click', () => {
        levelsPanel.hidden = true;
        scenes.go('game', { mode: 'std', index: n - 1, score: 0, lives: CONFIG.lives.start });
      });
      levelsGrid.appendChild(b);
    }
    const next = Math.min(cleared + 1, STD_LEVELS.length);
    $('lv-note').textContent =
      cleared >= STD_LEVELS.length
        ? 'Has superado todos los niveles.'
        : `Superados: ${cleared} de ${STD_LEVELS.length}. Siguiente: nivel ${next}.`;
  }
  $('btn-levels').addEventListener('click', () => {
    renderLevels();
    levelsPanel.hidden = false;
  });
  $('lv-close').addEventListener('click', () => {
    levelsPanel.hidden = true;
  });

  // Botones del menú.
  $('btn-play').addEventListener('click', () => scenes.go('game', { mode: 'std', index: 0, score: 0, lives: 3 }));
  $('btn-mylevels').addEventListener('click', openMyLevels);
  $('btn-editor').addEventListener('click', () => scenes.go('editor', {}));
  $('btn-export').addEventListener('click', exportBackup);
  $('btn-import').addEventListener('click', importFile);

  refreshBackupNote();
  return { toast, refresh: refreshBackupNote, openMyLevels, closeMyLevels, exportBackup, importFile };
}
