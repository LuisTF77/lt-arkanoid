import { CONFIG } from './config.js';

// Convierte teclado, ratón y táctil en un único objeto de entrada:
// { targetX, launch, fire, pause }. Mapa de teclas y gestos: especificación, sección 10.
export function createInput(canvas, mapper) {
  const { field, paddle, input: cfg } = CONFIG;
  const state = {
    targetX: (field.left + field.right) / 2,
    launch: false,
    fire: false,
    fireHeld: false,
    pause: false,
  };
  const keys = { left: false, right: false };
  const touch = { active: false, lastX: 0, startX: 0, startY: 0, startT: 0 };

  const clampX = (x) => Math.min(field.right, Math.max(field.left, x));

  // No se interceptan las teclas mientras se escribe en un campo del editor.
  const typing = (e) => e.target instanceof HTMLElement && e.target.matches('input, textarea, select');

  window.addEventListener('keydown', (e) => {
    if (typing(e)) return;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        keys.left = true;
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        keys.right = true;
        e.preventDefault();
        break;
      case 'Space':
        if (!e.repeat) {
          state.launch = true;
          state.fire = true;
        }
        state.fireHeld = true;
        e.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        if (!e.repeat) state.pause = true;
        break;
      default:
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'Space') state.fireHeld = false;
  });
  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    state.fireHeld = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    state.fireHeld = true;
    if (e.pointerType === 'mouse') {
      state.targetX = clampX(mapper.x(e.clientX));
      state.launch = true;
      state.fire = true;
    } else {
      touch.active = true;
      touch.lastX = e.clientX;
      touch.startX = e.clientX;
      touch.startY = e.clientY;
      touch.startT = performance.now();
    }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      state.targetX = clampX(mapper.x(e.clientX));
    } else if (touch.active) {
      // Arrastre relativo: el dedo no tiene que estar sobre la pala.
      state.targetX = clampX(state.targetX + mapper.dx(e.clientX - touch.lastX));
      touch.lastX = e.clientX;
    }
  });
  const endTouch = (e) => {
    state.fireHeld = false;
    if (e.pointerType === 'mouse' || !touch.active) return;
    touch.active = false;
    const moved = Math.hypot(e.clientX - touch.startX, e.clientY - touch.startY);
    if (e.type === 'pointerup' && moved < cfg.tapMaxPx && performance.now() - touch.startT < cfg.tapMaxMs) {
      state.launch = true;
      state.fire = true;
    }
  };
  canvas.addEventListener('pointerup', endTouch);
  canvas.addEventListener('pointercancel', endTouch);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    // Mueve la pala con el teclado y devuelve la entrada actual (las acciones
    // puntuales siguen activas hasta llamar a clearOneShots).
    peek(frameDt) {
      const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (dir !== 0) state.targetX = clampX(state.targetX + dir * paddle.keySpeed * frameDt);
      return { ...state };
    },
    requestPause() {
      state.pause = true;
    },
    clearOneShots() {
      state.launch = false;
      state.fire = false;
      state.pause = false;
    },
  };
}
