// Service worker. La versión se sube a mano y debe coincidir con src/version.js.
// La lista de archivos es fija: tests/precache.test.js comprueba que está completa.
const VERSION = '11';
const CACHE = `arkanoid-${VERSION}`;

const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'src/audio.js',
  'src/bot.js',
  'src/config.js',
  'src/debug.js',
  'src/devmode.js',
  'src/input.js',
  'src/main.js',
  'src/pwa.js',
  'src/render.js',
  'src/scenes.js',
  'src/sprites.js',
  'src/storage.js',
  'src/ui.js',
  'src/version.js',
  'src/editor/editor.js',
  'src/editor/palette.js',
  'src/levels/schema.js',
  'src/levels/std-levels.js',
  'src/levels/validate.js',
  'src/sim/ball.js',
  'src/sim/boss.js',
  'src/sim/bricks.js',
  'src/sim/capsules.js',
  'src/sim/collision.js',
  'src/sim/enemies.js',
  'src/sim/paddle.js',
  'src/sim/rng.js',
  'src/sim/rules.js',
  'src/sim/world.js',
];

self.addEventListener('install', (event) => {
  // No se llama a skipWaiting: la versión nueva espera a que el jugador la acepte en el menú.
  // `cache: 'reload'` descarga cada archivo del servidor, sin pasar por la caché HTTP del navegador:
  // si el servidor cachea los .js, la versión nueva no debe guardarse con archivos de la anterior.
  const requests = PRECACHE.map((url) => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error())),
    ),
  );
});
