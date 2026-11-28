import { CONFIG } from '../config.js';

export function createPaddle() {
  const { field, paddle: P } = CONFIG;
  const x = (field.left + field.right) / 2;
  return { x, px: x, y: P.y, w: P.wNormal, h: P.h };
}

export function movePaddle(paddle, targetX, field) {
  if (typeof targetX !== 'number' || Number.isNaN(targetX)) return;
  const half = paddle.w / 2;
  paddle.x = Math.min(field.right - half, Math.max(field.left + half, targetX));
}
