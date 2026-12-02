import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarArmazenamento, criarArmazenamentoEmMemoria } from '../nucleo/armazenamento.js';

test('grava e lê valores como JSON, com prefixo', () => {
  const a = criarArmazenamentoEmMemoria();
  assert.equal(a.gravar('config', { volume: 7 }), true);
  assert.deepEqual(a.ler('config'), { volume: 7 });
  assert.equal(a.backend.bruto.get('arena:config'), '{"volume":7}');
});

test('chave inexistente devolve null', () => {
  assert.equal(criarArmazenamentoEmMemoria().ler('nada'), null);
});

test('valor corrompido devolve null em vez de quebrar', () => {
  const a = criarArmazenamentoEmMemoria({ 'arena:config': '{quebrado' });
  assert.equal(a.ler('config'), null);
});

test('remover apaga a chave', () => {
  const a = criarArmazenamentoEmMemoria();
  a.gravar('x', 1);
  assert.equal(a.remover('x'), true);
  assert.equal(a.ler('x'), null);
});

test('armazenamento que lança erro (modo privado, cota cheia) não quebra o jogo', () => {
  const quebrado = {
    getItem() { throw new Error('bloqueado'); },
    setItem() { throw new Error('cota'); },
    removeItem() { throw new Error('bloqueado'); },
  };
  const a = criarArmazenamento(quebrado);
  assert.equal(a.gravar('x', 1), false);
  assert.equal(a.ler('x'), null);
  assert.equal(a.remover('x'), false);
});
