import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarLaco } from '../nucleo/laco.js';

test('um quadro de 1/60 s gera exatamente uma atualização', () => {
  const passos = [];
  const laco = criarLaco({ atualizar: (dt) => passos.push(dt) });
  assert.equal(laco.avancar(1 / 60), 1);
  assert.deepEqual(passos, [1 / 60]);
});

test('tempo menor que um passo acumula para o quadro seguinte', () => {
  let n = 0;
  const laco = criarLaco({ atualizar: () => { n += 1; } });
  assert.equal(laco.avancar(1 / 120), 0);
  assert.equal(laco.avancar(1 / 120), 1);
  assert.equal(n, 1);
});

test('0,05 s geram três passos', () => {
  const laco = criarLaco({ atualizar: () => {} });
  assert.equal(laco.avancar(0.05), 3);
});

test('um travamento longo é limitado a maxPassos e o resto é descartado', () => {
  let n = 0;
  const laco = criarLaco({ maxPassos: 5, atualizar: () => { n += 1; } });
  assert.equal(laco.avancar(1), 5);
  assert.equal(laco.avancar(1 / 60), 1);
  assert.equal(n, 6);
});

test('desenhar é chamado uma vez por avanço, mesmo sem atualização', () => {
  let desenhos = 0;
  const laco = criarLaco({ atualizar: () => {}, desenhar: () => { desenhos += 1; } });
  laco.avancar(0.001);
  laco.avancar(1 / 60);
  assert.equal(desenhos, 2);
});

test('dt negativo ou NaN é tratado como zero', () => {
  const laco = criarLaco({ atualizar: () => { throw new Error('não devia atualizar'); } });
  assert.equal(laco.avancar(-1), 0);
  assert.equal(laco.avancar(Number.NaN), 0);
});
