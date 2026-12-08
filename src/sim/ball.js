export function createBall(x, y, r) {
  // loopBounces: rebotes seguidos sin tocar la pala ni dañar un ladrillo rompible (ver antiLoop).
  return { x, y, px: x, py: y, vx: 0, vy: 0, r, speed: 0, stuck: true, loopBounces: 0 };
}

// Cambia el módulo de la velocidad sin cambiar la dirección.
export function setSpeed(ball, speed) {
  const current = Math.hypot(ball.vx, ball.vy);
  ball.speed = speed;
  if (current > 0) {
    ball.vx = (ball.vx / current) * speed;
    ball.vy = (ball.vy / current) * speed;
  }
}

export function launchBall(ball, speed, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  ball.vx = speed * Math.sin(a);
  ball.vy = -speed * Math.cos(a);
  ball.speed = speed;
  ball.stuck = false;
}
