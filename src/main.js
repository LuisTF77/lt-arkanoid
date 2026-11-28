import { createAudio } from './audio.js';
import { CONFIG } from './config.js';
import { createDebug } from './debug.js';
import { createEditor } from './editor/editor.js';
import { createInput } from './input.js';
import { applyUpdate, forceUpdate, initPwa } from './pwa.js';
import { createRenderer } from './render.js';
import { createScenes } from './scenes.js';
import { createUi } from './ui.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.mapper);
const audio = createAudio();

// scenes, editor y ui se necesitan entre sí: se enlazan con funciones.
let editor = null;
const scenes = createScenes({
  renderer,
  audio,
  hooks: { editor: () => editor },
  onSceneChange: (name) => {
    document.body.dataset.scene = name;
  },
});
const ui = createUi({ scenes });
editor = createEditor({
  ui,
  startTest: (level) => scenes.startTest(level),
  exit: () => scenes.go('menu', {}),
});

// Menú: versión visible, aviso de versión nueva y botón de forzar actualización.
$('version-label').textContent = `Versión ${VERSION}`;
let pendingUpdate = null;
initPwa({
  onUpdateReady: (reg) => {
    pendingUpdate = reg;
    $('btn-update').hidden = false;
  },
});
$('btn-update').addEventListener('click', () => pendingUpdate && applyUpdate(pendingUpdate));
$('btn-force').addEventListener('click', () => forceUpdate());

// Pausa, silencio y salir.
const muteButton = $('btn-mute');
const paintMute = () => {
  muteButton.textContent = audio.muted ? '\u{1F507}' : '\u{1F50A}';
  muteButton.setAttribute('aria-label', audio.muted ? 'Activar sonido' : 'Silenciar');
};
paintMute();
muteButton.addEventListener('click', () => {
  audio.unlock();
  audio.toggleMute();
  paintMute();
});
$('btn-pause').addEventListener('click', () => input.requestPause());
$('btn-exit').addEventListener('click', () => scenes.exitCurrent());

// Un botón con el foco se activaría con la barra espaciadora del juego: se le quita el foco al pulsarlo.
document.addEventListener('click', (e) => {
  if (e.target instanceof HTMLElement && e.target.matches('button')) e.target.blur();
});

const isTyping = (e) => e.target instanceof HTMLElement && e.target.matches('input, textarea, select');
window.addEventListener('keydown', (e) => {
  if (isTyping(e)) return;
  if (e.code === 'KeyM' && !e.repeat) {
    audio.toggleMute();
    paintMute();
  }
});

// El audio solo se activa tras el primer gesto del jugador.
const unlockAudio = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

const debug = new URLSearchParams(location.search).get('debug') === '1' ? createDebug(scenes) : null;
if (debug) window.__scenes = scenes;

document.addEventListener('visibilitychange', () => {
  if (document.hidden) scenes.onHidden();
  last = performance.now();
});

const STEP = 1 / CONFIG.sim.hz;
let last = performance.now();
let acc = 0;

function frame(now) {
  const frameDt = Math.min((now - last) / 1000, 0.25);
  last = now;
  acc += frameDt;

  let acts = input.peek(frameDt);
  let steps = 0;
  while (acc >= STEP && steps < CONFIG.sim.maxStepsPerFrame) {
    scenes.update(STEP, acts);
    // Las acciones puntuales solo valen para el primer paso del fotograma.
    if (steps === 0) {
      input.clearOneShots();
      acts = { ...acts, launch: false, fire: false, pause: false };
    }
    acc -= STEP;
    steps += 1;
  }
  if (steps === CONFIG.sim.maxStepsPerFrame) acc = 0;

  renderer.beginFrame();
  scenes.draw(acc / STEP);
  debug?.frame(now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
