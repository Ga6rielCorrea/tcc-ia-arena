import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODULOS } from '../modulos/lista.js';

test('cada módulo da lista existe e exporta instalar', async () => {
  assert.ok(MODULOS.length > 0);
  for (const caminho of MODULOS) {
    assert.match(caminho, /^\.\/modulos\/[a-z0-9-]+\.js$/);
    const modulo = await import(new URL(`../${caminho.slice(2)}`, import.meta.url));
    assert.equal(typeof modulo.instalar, 'function', caminho);
  }
});
