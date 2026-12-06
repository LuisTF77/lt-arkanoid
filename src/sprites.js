// Sprites prerenderizados en canvas fuera de pantalla. Paleta: especificación, sección 13.
export const PALETTE = {
  background: '#0b0f1f',
  wall: '#1b2447',
  hud: '#e8eefc',
  paddle: '#e8eefc',
  paddleEdge: '#5aa9ff',
  ball: '#ffffff',
  bricks: {
    w: '#e8eefc',
    o: '#ff9f43',
    c: '#2ed3e6',
    g: '#4cd964',
    r: '#ff5d5d',
    b: '#4d7cff',
    m: '#d65bff',
    y: '#ffd83d',
    s: '#b9c3d6',
    G: '#d4a017',
  },
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

// Marca del ladrillo indestructible (dorado): marco interior oscuro y dos
// remaches a los lados, como una placa metálica atornillada.
export function drawUnbreakableMark(x, bx, by, w, h) {
  const u = h / 8;
  x.strokeStyle = 'rgba(40,25,0,0.75)';
  x.lineWidth = 0.7 * u;
  x.strokeRect(bx + 1.6 * u, by + 1.6 * u, w - 3.2 * u, h - 3.2 * u);
  const r = 0.75 * u;
  const dx = 3 * u;
  const dy = h / 2;
  for (const [cx, cy] of [
    [bx + dx, by + dy],
    [bx + w - dx, by + dy],
  ]) {
    x.fillStyle = 'rgba(40,25,0,0.85)';
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = 'rgba(255,245,200,0.9)';
    x.beginPath();
    x.arc(cx - r * 0.35, cy - r * 0.35, r * 0.4, 0, Math.PI * 2);
    x.fill();
  }
}

function brickSprite(color, scale, w = 16, h = 8, unbreakable = false) {
  const c = makeCanvas(w * scale, h * scale);
  const x = c.getContext('2d');
  x.scale(scale, scale);
  const grad = x.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, shade(color, 0.18));
  grad.addColorStop(1, shade(color, -0.12));
  x.fillStyle = grad;
  x.fillRect(0.5, 0.5, w - 1, h - 1);
  x.strokeStyle = shade(color, -0.35);
  x.lineWidth = 0.6;
  x.strokeRect(0.5, 0.5, w - 1, h - 1);
  x.fillStyle = 'rgba(255,255,255,0.35)';
  x.fillRect(1.5, 1.2, w - 3, 1);
  if (unbreakable) drawUnbreakableMark(x, 0, 0, w, h);
  return c;
}

function capsuleSprite(code, color, scale, w = 16, h = 8) {
  const c = makeCanvas(w * scale, h * scale);
  const x = c.getContext('2d');
  x.scale(scale, scale);
  const grad = x.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, shade(color, 0.2));
  grad.addColorStop(1, shade(color, -0.15));
  x.fillStyle = grad;
  x.beginPath();
  x.roundRect(0.5, 0.5, w - 1, h - 1, 3.5);
  x.fill();
  x.strokeStyle = shade(color, -0.4);
  x.lineWidth = 0.7;
  x.stroke();
  x.fillStyle = '#ffffff';
  x.font = 'bold 7px "Courier New", monospace';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(code, w / 2, h / 2 + 0.5);
  return c;
}

const CAPSULE_COLORS = { L: '#ff5d5d', E: '#4d7cff', C: '#4cd964', S: '#ff9f43', D: '#2ed3e6', B: '#d65bff', P: '#ffd83d', X: '#8a93a8' };

function paddleSprite(w, scale, edge = PALETTE.paddleEdge, h = 8) {
  const c = makeCanvas(w * scale, h * scale);
  const x = c.getContext('2d');
  x.scale(scale, scale);
  const grad = x.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#9fb4dc');
  x.fillStyle = grad;
  x.beginPath();
  x.roundRect(0.5, 0.5, w - 1, h - 1, 3.5);
  x.fill();
  x.strokeStyle = edge;
  x.lineWidth = 1;
  x.stroke();
  return c;
}

// Pala de fuego (bomba cargada): cuerpo rojo y amarillo con llamas por encima. El sprite mide FLAME px más
// de alto que la pala y se dibuja subido esos píxeles. Varios fotogramas para que las llamas se muevan.
export const FLAME = 4;
const FIRE_FRAMES = 4;

function fireSprite(w, scale, edge, frame, h = 8) {
  const c = makeCanvas(w * scale, (h + FLAME) * scale);
  const x = c.getContext('2d');
  x.scale(scale, scale);
  // Llamas: lenguas de alto variable según el fotograma.
  const tongues = Math.round(w / 5);
  for (let i = 0; i < tongues; i++) {
    const cx = ((i + 0.5) * w) / tongues;
    const t = Math.sin(i * 2.1 + frame * 1.7) * 0.5 + 0.5;
    const tip = FLAME * (1 - t * 0.85);
    const half = w / tongues / 2 + 0.6;
    x.fillStyle = i % 2 === frame % 2 ? '#ffd83d' : '#ff9f43';
    x.beginPath();
    x.moveTo(cx - half, FLAME + 2);
    x.quadraticCurveTo(cx - half * 0.3, FLAME * 0.6, cx, tip);
    x.quadraticCurveTo(cx + half * 0.3, FLAME * 0.6, cx + half, FLAME + 2);
    x.closePath();
    x.fill();
  }
  // Cuerpo: amarillo arriba, naranja y rojo abajo, con brasas que cambian de sitio.
  const grad = x.createLinearGradient(0, FLAME, 0, FLAME + h);
  grad.addColorStop(0, '#fff3a0');
  grad.addColorStop(0.35, '#ffd83d');
  grad.addColorStop(0.65, '#ff7a1a');
  grad.addColorStop(1, '#d81e1e');
  x.fillStyle = grad;
  x.beginPath();
  x.roundRect(0.5, FLAME + 0.5, w - 1, h - 1, 3.5);
  x.fill();
  x.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 3; i++) {
    const ex = ((i * 11 + frame * 7) % (w - 6)) + 3;
    x.fillRect(ex, FLAME + 3 + ((i + frame) % 2), 1.2, 1.2);
  }
  x.strokeStyle = edge;
  x.lineWidth = 1;
  x.beginPath();
  x.roundRect(0.5, FLAME + 0.5, w - 1, h - 1, 3.5);
  x.stroke();
  return c;
}

function fireFrames(w, scale, edge) {
  return Array.from({ length: FIRE_FRAMES }, (_, f) => fireSprite(w, scale, edge, f));
}

export function createSprites(scale) {
  const bricks = {};
  for (const [code, color] of Object.entries(PALETTE.bricks)) bricks[code] = brickSprite(color, scale, 16, 8, code === 'G');
  const capsules = {};
  for (const [code, color] of Object.entries(CAPSULE_COLORS)) capsules[code] = capsuleSprite(code, color, scale);
  return {
    scale,
    bricks,
    capsules,
    // Pala según el modo: normal, expandida (E), láser (L) y atrapar (C).
    paddles: {
      normal: paddleSprite(32, scale),
      E: paddleSprite(48, scale),
      L: paddleSprite(32, scale, '#ff5d5d'),
      C: paddleSprite(32, scale, '#4cd964'),
    },
    // Pala de fuego según el modo (el borde conserva el color del láser y de atrapar).
    firePaddles: {
      normal: fireFrames(32, scale, '#d81e1e'),
      E: fireFrames(48, scale, '#d81e1e'),
      L: fireFrames(32, scale, '#ff5d5d'),
      C: fireFrames(32, scale, '#4cd964'),
    },
  };
}
