import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODULOS } from '../modulos/lista.js';
import { criarJogo } from '../nucleo/jogo.js';
import { SALA_DO_JOGO } from '../nucleo/sala.js';

const QUADRO = 1 / 60;

async function jogoCompleto() {
  const jogo = criarJogo({ mapa: SALA_DO_JOGO, semente: 7 });
  for (const caminho of MODULOS) jogo.instalar(await import(new URL(`../${caminho.slice(2)}`, import.meta.url)));
  jogo.novaPartida();
  return jogo;
}

const achar = (jogo, etiqueta, cor) => jogo.mundo.entidades.find((e) => e.etiqueta === etiqueta && (cor === undefined || e.cor === cor));

function segurar(jogo, tecla, segundos) {
  jogo.teclado.pressionar(tecla);
  for (let i = 0; i < Math.round(segundos * 60); i += 1) jogo.atualizar(QUADRO);
  jogo.teclado.soltar(tecla);
  jogo.atualizar(QUADRO);
}

function pegar(jogo, entidade) {
  jogo.mundo.jogador.x = entidade.x;
  jogo.mundo.jogador.y = entidade.y;
  jogo.atualizar(QUADRO);
}

test('a lista tem o exemplo, os 4 módulos do agente e os 2 que completam o jogo, com o painel de vida antes das chaves', () => {
  assert.deepEqual(MODULOS, [
    './modulos/exemplo.js',
    './modulos/moeda.js',
    './modulos/painel-tempo.js',
    './modulos/painel-vida.js',
    './modulos/patrulheiro.js',
    './modulos/chaves-portas.js',
    './modulos/estrelas.js',
  ]);
});

test('a partida começa com 5 itens para pegar: a moeda, as 2 chaves e as 2 estrelas', async () => {
  const jogo = await jogoCompleto();
  assert.equal(jogo.mundo.entidades.filter((e) => e.coletavel).length, 5);
});

test('dá para vencer andando: chave vermelha, porta vermelha, estrela, chave azul, porta azul, estrela', async () => {
  const jogo = await jogoCompleto();
  for (const p of jogo.mundo.entidades.filter((e) => e.etiqueta === 'patrulheiro')) jogo.mundo.removerEntidade(p);

  pegar(jogo, achar(jogo, 'chave', 'vermelha'));
  jogo.mundo.jogador.x = 452;
  jogo.mundo.jogador.y = 170;
  segurar(jogo, 'ArrowUp', 1.5);
  assert.equal(achar(jogo, 'porta', 'vermelha'), undefined, 'a porta vermelha abriu');
  assert.equal(jogo.mundo.contarEntidades('estrela'), 1, 'a estrela do cofre vermelho foi pega');

  pegar(jogo, achar(jogo, 'chave', 'azul'));
  jogo.mundo.jogador.x = 452;
  jogo.mundo.jogador.y = 292;
  segurar(jogo, 'ArrowDown', 1.5);

  const cena = jogo.cenas.atual();
  assert.equal(cena.titulo, 'Você venceu!');
  assert.match(cena.linhas[0], /^Pontos: \d+$/);
  assert.ok(Number(cena.linhas[0].slice(8)) >= 200);
});

test('sem a chave, a porta segura o jogador e o cofre continua fechado', async () => {
  const jogo = await jogoCompleto();
  for (const p of jogo.mundo.entidades.filter((e) => e.etiqueta === 'patrulheiro')) jogo.mundo.removerEntidade(p);
  jogo.mundo.jogador.x = 452;
  jogo.mundo.jogador.y = 170;
  segurar(jogo, 'ArrowUp', 1.5);
  assert.ok(achar(jogo, 'porta', 'vermelha'));
  assert.equal(jogo.mundo.contarEntidades('estrela'), 2);
  assert.equal(jogo.mundo.jogador.y, 160);
});
