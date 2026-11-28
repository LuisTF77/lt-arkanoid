import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(join(root, 'sw.js'), 'utf8');

function listFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(relative(root, full).split('\\').join('/'));
  }
  return out;
}

function precacheList() {
  const block = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw);
  assert.ok(block, 'no se encontró PRECACHE en sw.js');
  return [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

test('todo archivo de la aplicación está en el precaché de sw.js', () => {
  const list = new Set(precacheList());
  const required = ['index.html', 'manifest.webmanifest', ...listFiles(join(root, 'icons')), ...listFiles(join(root, 'src'))];
  const missing = required.filter((f) => !list.has(f));
  assert.deepEqual(missing, [], `faltan en el precaché: ${missing.join(', ')}`);
});

test('el precaché no lista archivos que no existen', () => {
  const missing = precacheList()
    .filter((f) => f !== './')
    .filter((f) => {
      try {
        statSync(join(root, f));
        return false;
      } catch {
        return true;
      }
    });
  assert.deepEqual(missing, []);
});

test('VERSION coincide en sw.js y src/version.js', () => {
  const a = /const VERSION = '([^']+)'/.exec(sw)?.[1];
  const b = /export const VERSION = '([^']+)'/.exec(readFileSync(join(root, 'src/version.js'), 'utf8'))?.[1];
  assert.ok(a && b);
  assert.equal(a, b);
});

test('el manifiesto apunta a iconos que existen', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) assert.ok(statSync(join(root, icon.src)).isFile(), icon.src);
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
  assert.ok(manifest.icons.some((i) => i.sizes === '192x192'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512'));
});
