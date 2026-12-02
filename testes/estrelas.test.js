import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarJogo } from '../nucleo/jogo.js';
import { criarMundo } from '../nucleo/mundo.js';
import { SALA_DO_JOGO } from '../nucleo/sala.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { criarEstrela, instalar } from '../modulos/estrelas.js';

const QUADRO = 1 / 60;
const COFRES = [{ x: 416, y: 96, largura: 64, altura: 32 }, { x: 416, y: 352, largura: 64, altura: 32 }];

function jogoComEstrelas() {
  const jogo = criarJogo({ mapa: SALA_DO_JOGO });
  instalar(jogo);
  jogo.novaPartida();
  return jogo;
}

const estrelas = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'estrela');

function encostar(jogo, entidade) {
  jogo.mundo.jogador.x = entidade.x;
  jogo.mundo.jogador.y = entidade.y;
  jogo.atualizar(QUADRO);
}

test('criarEstrela devolve uma entidade coletável de 16 × 16 com a etiqueta "estrela"', () => {
  const e = criarEstrela(40, 50);
  assert.deepEqual(
    { etiqueta: e.etiqueta, coletavel: e.coletavel, x: e.x, y: e.y, largura: e.largura, altura: e.altura },
    { etiqueta: 'estrela', coletavel: true, x: 40, y: 50, largura: 16, altura: 16 },
  );
});

test('encostar numa estrela tira a estrela da sala e dá 100 pontos', () => {
  const mundo = criarMundo();
  const estrela = mundo.adicionarEntidade(criarEstrela(100, 100));
  mundo.jogador.x = 96;
  mundo.jogador.y = 96;
  mundo.atualizar(QUADRO, criarTeclado());
  assert.equal(mundo.entidades.includes(estrela), false);
  assert.equal(mundo.jogador.pontos, 100);
});

test('cada partida nova põe uma estrela dentro de cada cofre e mostra o objetivo', () => {
  const jogo = jogoComEstrelas();
  const lista = estrelas(jogo.mundo);
  assert.equal(lista.length, 2);
  const dentro = (e, r) => e.x >= r.x && e.y >= r.y && e.x + e.largura <= r.x + r.largura && e.y + e.altura <= r.y + r.altura;
  for (const cofre of COFRES) assert.equal(lista.filter((e) => dentro(e, cofre)).length, 1);
  assert.ok(jogo.mundo.avisos.some((a) => a.texto === 'Pegue as 2 estrelas atrás das portas'));
});

test('pegar a primeira estrela avisa que falta 1 e a partida continua', () => {
  const jogo = jogoComEstrelas();
  encostar(jogo, estrelas(jogo.mundo)[0]);
  assert.ok(jogo.mundo.avisos.some((a) => a.texto === 'Estrela! Falta 1'));
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
});

test('pegar as duas estrelas mostra a tela "Você venceu!", com os pontos e o tempo da partida', () => {
  const jogo = jogoComEstrelas();
  for (let i = 0; i < 90; i += 1) jogo.atualizar(QUADRO);
  for (const estrela of estrelas(jogo.mundo)) encostar(jogo, estrela);
  const cena = jogo.cenas.atual();
  assert.equal(cena.tipo, 'tela-texto');
  assert.equal(cena.titulo, 'Você venceu!');
  assert.deepEqual(cena.linhas, ['Pontos: 200', 'Tempo: 00:01']);
});

test('na derrota continua a tela "Fim de jogo" da base', () => {
  const jogo = jogoComEstrelas();
  jogo.encerrarPartida('derrota');
  assert.equal(jogo.cenas.atual().titulo, 'Fim de jogo');
});

test('Enter na tela de vitória começa uma partida nova, com as duas estrelas de volta', () => {
  const jogo = jogoComEstrelas();
  for (const estrela of estrelas(jogo.mundo)) encostar(jogo, estrela);
  jogo.teclado.pressionar('Enter');
  jogo.atualizar(QUADRO);
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
  assert.equal(estrelas(jogo.mundo).length, 2);
});
