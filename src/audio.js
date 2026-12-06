import { getPrefs, setPrefs } from './storage.js';

// Efectos sintetizados con WebAudio, sin archivos. Ondas, frecuencias y duraciones:
// especificación, sección 13. No hay música.
const SOUNDS = {
  paddle: [{ type: 'square', f0: 220, dur: 0.06 }],
  brick: [{ type: 'square', f0: 440, dur: 0.05 }],
  silver: [{ type: 'triangle', f0: 330, dur: 0.08 }],
  gold: [{ type: 'sawtooth', f0: 180, dur: 0.08 }],
  capsule: [{ type: 'sine', f0: 660, f1: 990, dur: 0.15 }],
  laser: [{ type: 'sawtooth', f0: 1200, f1: 400, dur: 0.1, gain: 0.18 }],
  lifeLost: [{ type: 'sawtooth', f0: 300, f1: 80, dur: 0.5 }],
  levelCleared: [
    { type: 'sine', f0: 523, dur: 0.12, at: 0 },
    { type: 'sine', f0: 659, dur: 0.12, at: 0.12 },
    { type: 'sine', f0: 784, dur: 0.12, at: 0.24 },
  ],
  bossHit: [{ type: 'square', f0: 120, dur: 0.1 }],
  bomb: [
    { type: 'sawtooth', f0: 160, f1: 40, dur: 0.4, gain: 0.32 },
    { type: 'square', f0: 90, f1: 50, dur: 0.25, gain: 0.2 },
  ],
};

export function createAudio() {
  const prefs = getPrefs();
  let muted = prefs.muted;
  let volume = prefs.volume;
  let ctx = null;
  let master = null;
  const lastPlayed = {};

  function applyVolume() {
    if (master) master.gain.value = muted ? 0 : volume;
  }

  // Los móviles solo permiten audio tras un gesto del jugador.
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      applyVolume();
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone({ type, f0, f1 = f0, dur, gain = 0.28, at = 0 }) {
    const t0 = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.linearRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function play(name) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (lastPlayed[name] !== undefined && now - lastPlayed[name] < 0.02) return;
    lastPlayed[name] = now;
    for (const t of SOUNDS[name] ?? []) tone(t);
  }

  // Traduce los eventos de la simulación a sonidos.
  function handle(events) {
    for (const e of events) {
      switch (e.type) {
        case 'paddleHit':
          play('paddle');
          break;
        case 'brickHit':
          play(e.code === 's' ? 'silver' : e.code === 'G' ? 'gold' : 'brick');
          break;
        case 'enemyKilled':
          play('brick');
          break;
        case 'capsuleCaught':
        case 'extraLife':
          play('capsule');
          break;
        case 'laserFired':
          play('laser');
          break;
        case 'lifeLost':
          play('lifeLost');
          break;
        case 'levelCleared':
          play('levelCleared');
          break;
        case 'bombExploded':
          play('bomb');
          break;
        case 'bossHit':
          play('bossHit');
          break;
        case 'bossShot':
          play('laser');
          break;
        case 'shotHit':
          play('lifeLost');
          break;
        case 'bossDefeated':
          play('levelCleared');
          break;
        default:
      }
    }
  }

  return {
    unlock,
    handle,
    play,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      applyVolume();
      setPrefs({ muted });
      return muted;
    },
    setVolume(v) {
      volume = Math.min(1, Math.max(0, v));
      applyVolume();
      setPrefs({ volume });
    },
  };
}
