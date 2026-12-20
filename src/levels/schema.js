// Formato de nivel, versión 1. Ver docs/designs/arkanoid-rules-spec.md, sección 8.
export const LEVEL_VERSION = 1;
export const COLS = 13;
export const ROWS = 18;

export const EMPTY = '.';
export const DESTRUCTIBLE_CODES = 'wocgrbmys'.split('');
export const GOLD = 'G';
export const BRICK_CODES = [...DESTRUCTIBLE_CODES, GOLD];
export const CELL_CODES = [EMPTY, ...BRICK_CODES];
export const CAPSULE_CODES = ['L', 'E', 'C', 'S', 'D', 'B', 'P', 'X'];
export const ENEMY_TYPES = ['cono', 'orbe'];
export const OBJECTIVES = ['clear', 'boss'];

export const STD_ID = /^std-(0[1-9]|[1-3][0-9]|40)$/;
// Niveles fijos con jefe: el 20 y el jefe final del 40.
export const BOSS_LEVEL_IDS = ['std-20', 'std-40'];
export const USR_ID = /^usr-[0-9a-f-]{8,}$/i;
