import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarAleatorio } from '../nucleo/aleatorio.js';

test('mesma semente gera a mesma sequência', () => {
  const a = criarAleatorio(42);
  const b = criarAleatorio(42);
  for (let i = 0; i < 20; i += 1) assert.equal(a.proximo(), b.proximo());
});

test('sementes diferentes geram sequências diferentes', () => {
  assert.notEqual(criarAleatorio(1).proximo(), criarAleatorio(2).proximo());
});

test('proximo fica em [0, 1)', () => {
  const a = criarAleatorio(7);
  for (let i = 0; i < 1000; i += 1) {
    const v = a.proximo();
    assert.ok(v >= 0 && v < 1);
  }
});

test('inteiro inclui os dois limites e só eles', () => {
  const a = criarAleatorio(3);
  const vistos = new Set();
  for (let i = 0; i < 2000; i += 1) vistos.add(a.inteiro(1, 6));
  assert.deepEqual([...vistos].sort(), [1, 2, 3, 4, 5, 6]);
});

test('escolher devolve um item da lista ou undefined para lista vazia', () => {
  const a = criarAleatorio(5);
  assert.ok(['x', 'y'].includes(a.escolher(['x', 'y'])));
  assert.equal(a.escolher([]), undefined);
});
