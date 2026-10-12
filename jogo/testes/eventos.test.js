import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarEventos } from '../nucleo/eventos.js';

test('ouvir recebe os dados de emitir', () => {
  const e = criarEventos();
  const recebidos = [];
  e.ouvir('dano', (d) => recebidos.push(d));
  e.emitir('dano', { quantidade: 1 });
  assert.deepEqual(recebidos, [{ quantidade: 1 }]);
});

test('a função devolvida por ouvir cancela a assinatura', () => {
  const e = criarEventos();
  let n = 0;
  const cancelar = e.ouvir('x', () => { n += 1; });
  cancelar();
  e.emitir('x');
  assert.equal(n, 0);
});

test('emitir sem ouvintes não falha', () => {
  assert.doesNotThrow(() => criarEventos().emitir('nada', {}));
});

test('ouvinte que se cancela durante a emissão não quebra os demais', () => {
  const e = criarEventos();
  const ordem = [];
  const cancelar = e.ouvir('x', () => { ordem.push('a'); cancelar(); });
  e.ouvir('x', () => ordem.push('b'));
  e.emitir('x');
  e.emitir('x');
  assert.deepEqual(ordem, ['a', 'b', 'b']);
});
