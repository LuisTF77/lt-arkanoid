import { applyCapsule } from './sim/capsules.js';
import { VERSION } from './version.js';

const CAPSULE_ORDER = ['L', 'E', 'C', 'S', 'D', 'B', 'P', 'X'];

// Panel de depuración (solo en modo desarrollador): FPS medios de los últimos 60 s, bolas,
// errores capturados y atajos con Mayús: N saltar nivel, V vidas infinitas, C forzar cápsula.
export function createDebug(scenes) {
  const state = { errors: 0, infiniteLives: false, capsuleIndex: 0, samples: [], count: 0, windowStart: performance.now() };

  window.addEventListener('error', () => {
    state.errors += 1;
  });
  window.addEventListener('unhandledrejection', () => {
    state.errors += 1;
  });

  const panel = document.createElement('div');
  panel.style.cssText =
    'position:fixed;left:4px;bottom:4px;padding:3px 6px;background:rgba(0,0,0,.6);color:#9fe8a8;' +
    'font:11px/1.3 monospace;z-index:10;pointer-events:none;white-space:pre';
  document.body.appendChild(panel);

  window.addEventListener('keydown', (e) => {
    if (!e.shiftKey || (e.target instanceof HTMLElement && e.target.matches('input, textarea, select'))) return;
    const world = scenes.debugState().scene.world;
    if (e.code === 'KeyN') scenes.debugSkip();
    else if (e.code === 'KeyV') state.infiniteLives = !state.infiniteLives;
    else if (e.code === 'KeyB') state.autoplay = scenes.toggleAutoplay();
    else if (e.code === 'KeyC' && world) {
      applyCapsule(world, CAPSULE_ORDER[state.capsuleIndex % CAPSULE_ORDER.length], []);
      state.capsuleIndex += 1;
    }
  });

  let lastPaint = 0;
  return {
    // Se llama una vez por fotograma.
    frame(now) {
      state.count += 1;
      if (now - state.windowStart >= 1000) {
        state.samples.push((state.count * 1000) / (now - state.windowStart));
        if (state.samples.length > 60) state.samples.shift();
        state.count = 0;
        state.windowStart = now;
      }
      const world = scenes.debugState().scene.world;
      if (world) world.infiniteLives = state.infiniteLives;
      if (now - lastPaint < 250) return;
      lastPaint = now;
      const avg = state.samples.length ? state.samples.reduce((a, b) => a + b, 0) / state.samples.length : 0;
      panel.textContent =
        `v${VERSION}  FPS ${avg.toFixed(1)} (${state.samples.length} s)\n` +
        `bolas ${world ? world.balls.length : '-'}  rebotes ${world ? world.bounces : '-'}  vel ${world?.balls[0] ? Math.round(world.balls[0].speed) : '-'}  errores ${state.errors}\n` +
        `Mayús+N nivel  +V vidas ${state.infiniteLives ? 'ON' : 'off'}  +C cápsula  +B bot ${state.autoplay ? 'ON' : 'off'}`;
    },
    get errors() {
      return state.errors;
    },
  };
}
