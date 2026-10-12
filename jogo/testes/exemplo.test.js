import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarJogo } from '../nucleo/jogo.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { criarPlaca, instalar } from '../modulos/exemplo.js';

test('encostar na placa mostra o aviso uma vez por toque', () => {
  const m = criarMundo();
  const placa = m.adicionarEntidade(criarPlaca(m.jogador.x, m.jogador.y, 'oi'));
  const t = criarTeclado();
  m.atualizar(1 / 60, t);
  m.atualizar(1 / 60, t);
  assert.equal(m.avisos.length, 1);
  placa.x = 500;
  m.atualizar(1 / 60, t);
  placa.x = m.jogador.x;
  m.atualizar(1 / 60, t);
  assert.equal(m.avisos.length, 2);
});

test('instalar coloca a placa em toda nova partida', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('placa'), 1);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('placa'), 1);
});
