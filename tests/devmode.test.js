import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkDevCode } from '../src/devmode.js';

test('el modo desarrollador rechaza códigos vacíos o incorrectos', async () => {
  assert.equal(await checkDevCode(''), false);
  assert.equal(await checkDevCode('   '), false);
  assert.equal(await checkDevCode('debug'), false);
  assert.equal(await checkDevCode('1234'), false);
});

test('el código correcto se acepta sin importar mayúsculas ni espacios', { skip: !process.env.DEV_CODE }, async () => {
  assert.equal(await checkDevCode(process.env.DEV_CODE), true);
  assert.equal(await checkDevCode(` ${process.env.DEV_CODE.toUpperCase()} `), true);
});
