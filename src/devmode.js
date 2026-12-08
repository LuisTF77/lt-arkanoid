// Modo desarrollador oculto. El código no está en el repositorio: solo su huella SHA-256.
// Para cambiarlo, calcula la huella de `lt-arkanoid:` + código nuevo en minúsculas
// (por ejemplo con `node -e` y crypto.createHash('sha256')) y sustituye CODE_HASH.
const CODE_HASH = 'f242e0a01dd340bcfcf9441e28196d71a34e1eb8a604c2249b01808765956ba5';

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
