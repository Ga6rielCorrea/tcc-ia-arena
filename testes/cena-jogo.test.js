import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarCenaJogo } from '../nucleo/cena-jogo.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';

test('sem pedido de pausa, a cena atualiza o mundo', () => {
  const m = criarMundo();
  criarCenaJogo(m).atualizar(0.5, criarTeclado());
  assert.equal(m.tempoDeSala, 0.5);
});

test('Esc com pedido de pausa aceito não atualiza o mundo naquele quadro', () => {
  const m = criarMundo();
  let pedidos = 0;
  const cena = criarCenaJogo(m, { aoPedirPausa: () => { pedidos += 1; return true; } });
  const t = criarTeclado();
  t.pressionar('Escape');
  cena.atualizar(0.5, t);
  assert.equal(pedidos, 1);
  assert.equal(m.tempoDeSala, 0);
});

test('pedido de pausa recusado (false) deixa o mundo seguir', () => {
  const m = criarMundo();
  const cena = criarCenaJogo(m, { aoPedirPausa: () => false });
  const t = criarTeclado();
  t.pressionar('Escape');
  cena.atualizar(0.5, t);
  assert.equal(m.tempoDeSala, 0.5);
});

test('desenhar pinta entidades e avisos sem erro', () => {
  const m = criarMundo();
  let desenhouEntidade = false;
  m.adicionarEntidade({ desenhar: () => { desenhouEntidade = true; } });
  m.mostrarAviso('olá');
  const ctx = criarCtxFalso();
  criarCenaJogo(m).desenhar(ctx);
  assert.equal(desenhouEntidade, true);
  assert.ok(textosDesenhados(ctx).includes('olá'));
});
