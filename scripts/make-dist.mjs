// Prepara la carpeta `dist/` solo con lo que el juego necesita en producción.
// Así no se publican los documentos de diseño, los informes ni las pruebas.
// Uso: npm run dist
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

const INCLUDE = ['index.html', 'manifest.webmanifest', 'sw.js', 'netlify.toml', '.htaccess', 'icons', 'src'];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
for (const name of INCLUDE) {
  const from = join(root, name);
  if (!existsSync(from)) throw new Error(`Falta ${name}`);
  cpSync(from, join(dist, name), { recursive: true });
}

function count(dir) {
  return readdirSync(dir).reduce((n, f) => {
    const p = join(dir, f);
    return n + (statSync(p).isDirectory() ? count(p) : 1);
  }, 0);
}
console.log(`dist/ listo con ${count(dist)} archivos`);
