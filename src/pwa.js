// Registro del service worker y flujo de actualización. Especificación, sección 12.
// En localhost no se registra (para no servir código viejo al desarrollar), salvo con ?sw=1.
let applying = false;

export function initPwa({ onUpdateReady }) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const host = location.hostname;
  const isDev = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (isDev && new URLSearchParams(location.search).get('sw') !== '1') return;

  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      // Solo es una actualización si ya había un service worker controlando la página.
      const check = () => {
        if (reg.waiting && navigator.serviceWorker.controller) onUpdateReady(reg);
      };
      check();
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed') check();
        });
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
      reg.update().catch(() => {});
    })
    .catch(() => {});

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying && !reloading) {
      reloading = true;
      location.reload();
    }
  });
}

// Activa la versión que espera y recarga. Solo se llama desde el menú.
export function applyUpdate(reg) {
  applying = true;
  reg.waiting?.postMessage('SKIP_WAITING');
}

// Borra las cachés y los service workers, y recarga.
export async function forceUpdate() {
  try {
    if ('caches' in window) {
      for (const key of await caches.keys()) await caches.delete(key);
    }
    if ('serviceWorker' in navigator) {
      for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
    }
  } finally {
    location.reload();
  }
}
