import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarJogo } from '../nucleo/jogo.js';

test('novaPartida cria o mundo, roda os preparos dos módulos e entra na cena de jogo', () => {
  const jogo = criarJogo();
  const ordem = [];
  jogo.aoNovaPartida.push((j) => ordem.push(['a', j === jogo]));
  jogo.aoNovaPartida.push(() => ordem.push(['b', true]));
  const mundo = jogo.novaPartida();
  assert.equal(jogo.mundo, mundo);
  assert.deepEqual(ordem, [['a', true], ['b', true]]);
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
});

test('iniciar usa a cena inicial quando um módulo a define', () => {
  const jogo = criarJogo();
  jogo.criarCenaInicial = () => ({ tipo: 'menu' });
  jogo.iniciar();
  assert.equal(jogo.cenas.atual().tipo, 'menu');
});

test('iniciar sem cena inicial começa a partida direto', () => {
  const jogo = criarJogo();
  jogo.iniciar();
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
});

test('Esc na partida chama aoPedirPausa quando ele existe', () => {
  const jogo = criarJogo();
  let pausas = 0;
  jogo.aoPedirPausa = (j) => { pausas += 1; assert.equal(j, jogo); };
  jogo.novaPartida();
  jogo.teclado.pressionar('Escape');
  jogo.atualizar(1 / 60);
  assert.equal(pausas, 1);
  assert.equal(jogo.mundo.tempoDeSala, 0);
});

test('sem aoPedirPausa, Esc não interrompe a partida', () => {
  const jogo = criarJogo();
  jogo.novaPartida();
  jogo.teclado.pressionar('Escape');
  jogo.atualizar(1 / 60);
  assert.ok(jogo.mundo.tempoDeSala > 0);
});

test('derrota mostra a tela padrão de fim de jogo, e Enter recomeça', () => {
  const jogo = criarJogo();
  jogo.novaPartida();
  const primeiroMundo = jogo.mundo;
  jogo.mundo.jogador.receberDano(jogo.mundo, 99);
  assert.equal(jogo.cenas.atual().tipo, 'tela-texto');
  assert.equal(jogo.cenas.atual().titulo, 'Fim de jogo');
  jogo.teclado.pressionar('Enter');
  jogo.atualizar(1 / 60);
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
  assert.notEqual(jogo.mundo, primeiroMundo);
});

test('um módulo pode assumir o fim de partida devolvendo uma cena', () => {
  const jogo = criarJogo();
  jogo.aoFimDePartida.push((j, resultado) => ({ tipo: 'registro', resultado }));
  jogo.novaPartida();
  jogo.mundo.jogador.receberDano(jogo.mundo, 99);
  assert.equal(jogo.cenas.atual().tipo, 'registro');
  assert.equal(jogo.cenas.atual().resultado, 'derrota');
});

test('instalar exige a função instalar(jogo)', () => {
  const jogo = criarJogo();
  assert.throws(() => jogo.instalar({}), /instalar\(jogo\)/);
  let recebido = null;
  jogo.instalar({ instalar: (j) => { recebido = j; } });
  assert.equal(recebido, jogo);
});

test('atualizar limpa os toques no fim de cada quadro', () => {
  const jogo = criarJogo();
  jogo.novaPartida();
  jogo.teclado.pressionar('Enter');
  jogo.atualizar(1 / 60);
  assert.equal(jogo.teclado.foiPressionada('Enter'), false);
});
