import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarJogo } from '../nucleo/jogo.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarCtxFalso } from './apoio/ctx-falso.js';
import { textosComEstilo } from './apoio/textos.js';
import { criarPainelVida, instalar } from '../modulos/painel-vida.js';

const QUADRO = 1 / 60;

function desenhar(painel, mundo) {
  const ctx = criarCtxFalso();
  painel.desenhar(ctx, mundo);
  return { lidos: textosComEstilo(ctx), chamadas: ctx.chamadas };
}

test('perder vida mostra "-1" em vermelho logo abaixo da vida, durante 1 s', () => {
  const mundo = criarMundo();
  const painel = criarPainelVida();
  painel.atualizar(QUADRO, mundo);
  mundo.jogador.receberDano(mundo, 1);
  painel.atualizar(QUADRO, mundo);
  const perda = desenhar(painel, mundo).lidos.find((t) => t.texto === '-1');
  assert.ok(perda, 'o "-1" deveria aparecer');
  assert.deepEqual({ x: perda.x, y: perda.y, cor: perda.cor }, { x: 8, y: 34, cor: '#ff5c5c' });
  for (let i = 0; i < 59; i += 1) painel.atualizar(QUADRO, mundo);
  assert.ok(desenhar(painel, mundo).lidos.some((t) => t.texto === '-1'), 'ainda dentro de 1 s');
  painel.atualizar(QUADRO, mundo);
  assert.equal(desenhar(painel, mundo).lidos.some((t) => t.texto === '-1'), false, 'depois de 1 s some');
});

test('perder vida pinta uma linha vermelha na base do painel, fora do texto da vida', () => {
  const mundo = criarMundo();
  const painel = criarPainelVida();
  painel.atualizar(QUADRO, mundo);
  const linhaVermelha = (chamadas) => chamadas.some((c, i) => c.metodo === 'fillRect'
    && c.args[1] === 26 && c.args[3] === 2 && chamadas.slice(0, i).reverse().find((a) => a.propriedade === 'fillStyle')?.valor === '#ff5c5c');
  assert.equal(linhaVermelha(desenhar(painel, mundo).chamadas), false);
  mundo.jogador.receberDano(mundo, 1);
  painel.atualizar(QUADRO, mundo);
  assert.equal(linhaVermelha(desenhar(painel, mundo).chamadas), true);
});

test('a primeira atualização não mostra perda, mesmo começando com a vida abaixo do máximo', () => {
  const mundo = criarMundo();
  mundo.jogador.vida = 2;
  const painel = criarPainelVida();
  painel.atualizar(QUADRO, mundo);
  assert.equal(desenhar(painel, mundo).lidos.some((t) => t.texto.startsWith('-')), false);
});

test('instalar põe uma camada nova do painel a cada partida', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const primeira = jogo.novaPartida();
  assert.equal(primeira.camadasHud.length, 1);
  const segunda = jogo.novaPartida();
  assert.equal(segunda.camadasHud.length, 1);
  assert.notEqual(segunda.camadasHud[0], primeira.camadasHud[0]);
});
