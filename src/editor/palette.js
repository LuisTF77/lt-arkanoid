import { CAPSULES } from '../sim/capsules.js';
import { PALETTE } from '../sprites.js';

const BRICK_NAMES = {
  w: 'Blanco',
  o: 'Naranja',
  c: 'Cian',
  g: 'Verde',
  r: 'Rojo',
  b: 'Azul',
  m: 'Magenta',
  y: 'Amarillo',
  s: 'Plateado',
  G: 'Dorado',
};

export const BRICK_TOOLS = Object.keys(BRICK_NAMES).map((code) => ({
  kind: 'brick',
  code,
  label: BRICK_NAMES[code],
  color: PALETTE.bricks[code],
}));

export const CAPSULE_TOOLS = Object.entries(CAPSULES).map(([code, c]) => ({
  kind: 'capsule',
  code,
  label: `Cápsula ${c.name}`,
  color: c.color,
}));

export const ERASER = { kind: 'erase', code: '.', label: 'Borrar', color: '#1b2447' };
