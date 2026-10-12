import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarGerenciadorDeCenas } from '../nucleo/cenas.js';

function cenaRegistrando(nome, registro) {
  return {
    nome,
    aoEntrar: () => registro.push(`${nome}:entrar`),
    aoSair: () => registro.push(`${nome}:sair`),
    aoCobrir: () => registro.push(`${nome}:cobrir`),
    aoDescobrir: () => registro.push(`${nome}:descobrir`),
    atualizar: () => registro.push(`${nome}:atualizar`),
    desenhar: () => registro.push(`${nome}:desenhar`),
  };
}

test('trocar esvazia a pilha e entra na nova cena', () => {
  const r = [];
  const g = criarGerenciadorDeCenas();
  g.trocar(cenaRegistrando('a', r));
  g.empilhar(cenaRegistrando('b', r));
  g.trocar(cenaRegistrando('c', r));
  assert.equal(g.tamanho(), 1);
  assert.equal(g.atual().nome, 'c');
  assert.deepEqual(r, ['a:entrar', 'a:cobrir', 'b:entrar', 'b:sair', 'a:sair', 'c:entrar']);
});

test('empilhar cobre a cena de baixo e desempilhar a descobre', () => {
  const r = [];
  const g = criarGerenciadorDeCenas();
  g.trocar(cenaRegistrando('jogo', r));
  g.empilhar(cenaRegistrando('pausa', r));
  assert.equal(g.desempilhar().nome, 'pausa');
  assert.deepEqual(r, ['jogo:entrar', 'jogo:cobrir', 'pausa:entrar', 'pausa:sair', 'jogo:descobrir']);
});

test('a última cena nunca é desempilhada', () => {
  const g = criarGerenciadorDeCenas();
  g.trocar(cenaRegistrando('unica', []));
  assert.equal(g.desempilhar(), undefined);
  assert.equal(g.tamanho(), 1);
});

test('só a cena do topo atualiza, mas todas desenham de baixo para cima', () => {
  const r = [];
  const g = criarGerenciadorDeCenas();
  g.trocar(cenaRegistrando('jogo', r));
  g.empilhar(cenaRegistrando('pausa', r));
  r.length = 0;
  g.atualizar(1 / 60, null);
  g.desenhar(null);
  assert.deepEqual(r, ['pausa:atualizar', 'jogo:desenhar', 'pausa:desenhar']);
});

test('gerenciador vazio não falha', () => {
  const g = criarGerenciadorDeCenas();
  assert.doesNotThrow(() => { g.atualizar(1, null); g.desenhar(null); });
  assert.equal(g.atual(), undefined);
});
