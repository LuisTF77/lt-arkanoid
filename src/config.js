// Valores iniciales de la especificación (docs/designs/arkanoid-rules-spec.md).
// Todos son provisionales y se calibran jugando. Solo datos, sin lógica.
export const CONFIG = {
  sim: { hz: 120, maxStepsPerFrame: 10 },
  view: { width: 224, height: 256, dprMax: 2 },
  // Zona de juego: paredes de 8 px a cada lado y techo bajo la cabecera.
  field: { left: 8, right: 216, top: 24, bottom: 256 },
  // Rejilla de nivel: 13 columnas x 18 filas de ladrillos de 16 x 8 px.
  grid: { cols: 13, rows: 18, brickW: 16, brickH: 8, x: 8, y: 24 },
  paddle: {
    y: 232,
    h: 8,
    wNormal: 32,
    wExpanded: 48,
    keySpeed: 220,
    maxAngleDeg: 60,
    minVerticalRatio: 0.25,
  },
  ball: {
    radius: 3,
    speedStart: 120,
    speedMax: 300,
    accelStep: 8,
    accelEveryHits: 10,
    maxSubstepPx: 4,
    launchAngleDeg: 15,
    // Desde el nivel `from`, la bola sale `step` px/s más rápida por cada nivel, hasta `max`.
    levelSpeed: { from: 21, step: 2, max: 160 },
    // Aceleración por rebotes: tras `afterBounces` rebotes (paredes, pala y ladrillos) la bola gana
    // `step` px/s en cada rebote, hasta `maxSpeed`. Se puede cambiar en el menú (Ajustes).
    // afterBounces = 0 o step = 0 la desactivan.
    ramp: { afterBounces: 200, step: 1, maxSpeed: 480, maxAfterBounces: 5000, maxStep: 20 },
    // Anti-bucle: si una bola rebota `bounces` veces seguidas (paredes y ladrillos dorados o que no
    // daña) sin tocar la pala ni dañar un ladrillo rompible, su dirección gira entre `minDeg` y
    // `maxDeg` grados, a un lado o al otro al azar. Evita que se quede rebotando para siempre, por
    // ejemplo entre un dorado y el techo. bounces = 0 lo desactiva.
    antiLoop: { bounces: 20, minDeg: 10, maxDeg: 25 },
  },
  lives: { start: 3, max: 6 },
  points: {
    enemyKill: 100,
    skipLevel: 10000,
    extraLifeFirst: 20000,
    extraLifeSecond: 60000,
    extraLifeEvery: 60000,
  },
  capsule: {
    w: 16,
    h: 8,
    fallSpeed: 60,
    slowFactor: 0.6,
    slowSeconds: 15,
    multiAngleDeg: 20,
    maxBalls: 8,
    // Bomba (X): radio de la explosión en casillas, bolas tras explotar y duración del destello.
    bombRadius: 3,
    bombBalls: 5,
    bombFlashSeconds: 0.35,
  },
  // Jefe del nivel 20. Especificación, sección 6. Fases según la vida restante.
  boss: {
    w: 48,
    h: 32,
    // Centro vertical. El jefe toca el techo (24 + 32 / 2): sin hueco por encima, la bola no puede
    // quedar atrapada entre el techo y el jefe ni golpearlo en rebotes seguidos.
    y: 40,
    hp: 36,
    invulnSeconds: 0.15,
    dyingSeconds: 2,
    points: 50000,
    shotSpeed: 65,
    // Con 40 px entre proyectiles la pala (32 px) cabe entre dos: se puede pasar por el hueco.
    shotSpacing: 40,
    laserBulletsPerHit: 4,
    phases: [
      { minHp: 25, speedX: 40, interval: 2.8, shots: 1 },
      { minHp: 12, speedX: 60, interval: 2.2, shots: 2 },
      { minHp: 0, speedX: 80, interval: 1.8, shots: 2 },
    ],
    colors: ['#7f8db3', '#ff9f43', '#ff5d5d'],
  },
  // Jefe final del nivel 40: más vida, cuatro fases, más rápido y, desde la segunda fase,
  // disparos dirigidos hacia donde está la pala. Toda la ráfaga lleva la misma dirección,
  // así que el hueco de shotSpacing entre proyectiles se mantiene.
  bossFinal: {
    kind: 'final',
    w: 56,
    h: 32,
    y: 40,
    hp: 50,
    invulnSeconds: 0.15,
    dyingSeconds: 2.5,
    points: 100000,
    shotSpeed: 65,
    shotSpacing: 40,
    laserBulletsPerHit: 6,
    // Pendiente máxima de un disparo dirigido (px en horizontal por px en vertical).
    maxAimSlope: 0.4,
    phases: [
      { minHp: 38, speedX: 45, interval: 2.6, shots: 2, shotSpeed: 65, aimed: false },
      { minHp: 25, speedX: 60, interval: 2.2, shots: 2, shotSpeed: 70, aimed: true },
      { minHp: 12, speedX: 80, interval: 2.0, shots: 2, shotSpeed: 75, aimed: true },
      { minHp: 0, speedX: 95, interval: 1.7, shots: 3, shotSpeed: 80, aimed: true },
    ],
    colors: ['#b48cff', '#ff6bd6', '#ff9f43', '#ff3b3b'],
  },
  laser: { maxBullets: 2, perSecond: 4, bulletSpeed: 300, bulletW: 2, bulletH: 6 },
  enemy: {
    w: 12,
    h: 12,
    firstSpawnSeconds: 5,
    spawnMinSeconds: 8,
    spawnMaxSeconds: 12,
    coneSpeedY: 30,
    coneSwayX: 25,
    orbeSpeedX: 35,
    orbeSpeedY: 25,
    lifetimeSeconds: 25,
  },
  input: { tapMaxMs: 200, tapMaxPx: 10 },
};
