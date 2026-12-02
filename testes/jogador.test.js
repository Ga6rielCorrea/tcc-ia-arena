import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPO_INVULNERAVEL, VELOCIDADE_BASE } from '../nucleo/jogador.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';

const ABERTA = [
  '##########',
  '#J.......#',
  '#........#',
  '#........#',
  '##########',
];

function simular(mundo, teclado, segundos) {
  const passos = Math.round(segundos * 60);
  for (let i = 0; i < passos; i += 1) mundo.atualizar(1 / 60, teclado);
}

const perto = (a, b) => Math.abs(a - b) < 1e-6;

test('o jogador começa no marcador J, centrado no bloco', () => {
  const m = criarMundo({ mapa: ABERTA });
  assert.equal(m.jogador.x, 36);
  assert.equal(m.jogador.y, 36);
});

test('anda 160 px por segundo para a direita', () => {
  const m = criarMundo({ mapa: ABERTA });
  const t = criarTeclado();
  t.pressionar('ArrowRight');
  simular(m, t, 1);
  assert.ok(perto(m.jogador.x, 36 + VELOCIDADE_BASE));
  assert.equal(m.jogador.y, 36);
});

test('na diagonal a velocidade total continua 160 px/s', () => {
  const m = criarMundo({ mapa: ABERTA });
  const t = criarTeclado();
  t.pressionar('KeyD');
  t.pressionar('KeyS');
  simular(m, t, 0.25);
  const distancia = Math.hypot(m.jogador.x - 36, m.jogador.y - 36);
  assert.ok(perto(distancia, VELOCIDADE_BASE * 0.25));
});

test('para ao encostar na parede', () => {
  const m = criarMundo({ mapa: ABERTA });
  const t = criarTeclado();
  t.pressionar('ArrowRight');
  simular(m, t, 3);
  assert.equal(m.jogador.x, 288 - 24);
});

test('modificadores de velocidade multiplicam a velocidade base', () => {
  const m = criarMundo({ mapa: ABERTA });
  m.modificadoresDeVelocidade.push(() => 1.5);
  const t = criarTeclado();
  t.pressionar('ArrowRight');
  simular(m, t, 0.5);
  assert.ok(perto(m.jogador.x, 36 + VELOCIDADE_BASE * 1.5 * 0.5));
});

test('dano tira vida, avisa e deixa o jogador invulnerável por 1 s', () => {
  const m = criarMundo({ mapa: ABERTA });
  const danos = [];
  m.eventos.ouvir('dano', (d) => danos.push(d));
  assert.equal(m.jogador.receberDano(m, 1), 1);
  assert.equal(m.jogador.vida, 2);
  assert.equal(m.jogador.receberDano(m, 1), 0);
  assert.equal(m.jogador.vida, 2);
  simular(m, criarTeclado(), TEMPO_INVULNERAVEL);
  assert.equal(m.jogador.receberDano(m, 1), 1);
  assert.equal(m.jogador.vida, 1);
  assert.equal(danos.length, 2);
});

test('um filtro de dano pode anular o golpe, e a proteção de 1 s vale também', () => {
  const m = criarMundo({ mapa: ABERTA });
  const evitados = [];
  m.eventos.ouvir('dano-evitado', (d) => evitados.push(d));
  m.filtrosDeDano.push(() => 0);
  assert.equal(m.jogador.receberDano(m, 1), 0);
  assert.equal(m.jogador.vida, 3);
  assert.equal(evitados.length, 1);
  assert.ok(m.jogador.invulneravel > 0);
});

test('vida zerada emite derrota uma única vez', () => {
  const m = criarMundo({ mapa: ABERTA });
  let derrotas = 0;
  m.eventos.ouvir('derrota', () => { derrotas += 1; });
  m.jogador.receberDano(m, 5);
  assert.equal(m.jogador.vida, 0);
  m.jogador.invulneravel = 0;
  m.jogador.receberDano(m, 1);
  assert.equal(derrotas, 1);
});

test('curar respeita a vida máxima e só avisa quando cura', () => {
  const m = criarMundo({ mapa: ABERTA });
  const curas = [];
  m.eventos.ouvir('cura', (d) => curas.push(d));
  assert.equal(m.jogador.curar(m, 1), 0);
  m.jogador.vida = 1;
  assert.equal(m.jogador.curar(m, 5), 2);
  assert.equal(m.jogador.vida, 3);
  assert.equal(curas.length, 1);
});

test('ganharPontos soma e avisa', () => {
  const m = criarMundo({ mapa: ABERTA });
  const avisos = [];
  m.eventos.ouvir('pontos', (d) => avisos.push(d));
  m.jogador.ganharPontos(m, 10);
  m.jogador.ganharPontos(m, 5);
  assert.equal(m.jogador.pontos, 15);
  assert.deepEqual(avisos.at(-1), { quantidade: 5, total: 15 });
});
