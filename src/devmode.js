// Modo desarrollador oculto. El código no está en el repositorio: solo su huella SHA-256.
// Para cambiarlo, calcula la huella de `lt-arkanoid:` + código nuevo en minúsculas
// (por ejemplo con `node -e` y crypto.createHash('sha256')) y sustituye CODE_HASH.
const CODE_HASH = '7ef138448dfe9d88f7e5ab8707ef34e8843b2b94bead0b48b7f0f4351d0709a0';

export function normalizeCode(code) {
  return String(code ?? '').trim().toLowerCase();
}

async function sha256Hex(text) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return '';
  const buf = await subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// true si el código es el correcto.
export async function checkDevCode(code) {
  const c = normalizeCode(code);
  if (!c) return false;
  return (await sha256Hex(`lt-arkanoid:${c}`)) === CODE_HASH;
}
