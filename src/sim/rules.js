import { CONFIG } from '../config.js';

// Siguiente umbral de vida extra por puntuación: 20 000, 60 000 y cada 60 000.
export function nextExtraAfter(score) {
  const P = CONFIG.points;
  if (score < P.extraLifeFirst) return P.extraLifeFirst;
  if (score < P.extraLifeSecond) return P.extraLifeSecond;
  return (Math.floor(score / P.extraLifeEvery) + 1) * P.extraLifeEvery;
}

export function addScore(world, points, events) {
  world.score += points;
  while (world.score >= world.nextExtra) {
    if (world.lives < CONFIG.lives.max) world.lives += 1;
    events.push({ type: 'extraLife', lives: world.lives });
    world.nextExtra = nextExtraAfter(world.score);
  }
}

export function completeLevel(world, events) {
  if (world.phase === 'cleared' || world.phase === 'gameOver') return;
  world.phase = 'cleared';
  events.push({ type: 'levelCleared', score: world.score });
}
