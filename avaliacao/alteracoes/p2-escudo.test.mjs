import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colocarSobre, doModulo, doNucleo, noCentroDoPonto, passar, QUADRO } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarEscudo, instalar } = await doModulo('escudo');

const TRES_QUADROS = 3 * QUADRO;

const escudosDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'escudo');
const caixaDe = (e) => ({ x: e.x, y: e.y, largura: e.largura, altura: e.altura, coletavel: e.coletavel });
const tomarDano = (mundo) => mundo.jogador.receberDano(mundo, 1);

function jogoComEscudo() {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  return jogo;
}

function colocarEscudo(mundo) {
  const lugar = noCentroDoPonto(mundo.sala.pontos('i')[3], 16);
  return mundo.adicionarEntidade(criarEscudo(lugar.x, lugar.y));
}

function mundoComEscudo() {
  const { mundo } = jogoComEscudo();
  for (const escudo of escudosDe(mundo)) mundo.removerEntidade(escudo);
  return { mundo, escudo: colocarEscudo(mundo) };
}

function voltarAoInicio(mundo) {
  mundo.jogador.x = 36;
  mundo.jogador.y = 36;
}

function pegar(mundo, escudo) {
  colocarSobre(mundo.jogador, escudo);
  passar(mundo, TRES_QUADROS);
  voltarAoInicio(mundo);
}

function escudoPegoHa(segundos) {
  const { mundo, escudo } = mundoComEscudo();
  pegar(mundo, escudo);
  passar(mundo, segundos - TRES_QUADROS);
  return mundo;
}

function outroEscudoAos3s() {
  const mundo = escudoPegoHa(3);
  pegar(mundo, colocarEscudo(mundo));
  return mundo;
}

const escudosNoLugar = (mundo, lugar) => escudosDe(mundo).filter((e) => e.x === lugar.x && e.y === lugar.y);

test('R1.1 - encostar no escudo tira o escudo do mundo', () => {
  const { mundo, escudo } = mundoComEscudo();
  pegar(mundo, escudo);
  assert.ok(!mundo.entidades.includes(escudo));
  assert.equal(mundo.contarEntidades('escudo'), 0);
});

test('R1.2 - sem encostar, o escudo fica no mundo e o dano tira vida', () => {
  const { mundo, escudo } = mundoComEscudo();
  mundo.jogador.x = escudo.x + escudo.largura + 2;
  mundo.jogador.y = escudo.y;
  passar(mundo, TRES_QUADROS);
  assert.ok(mundo.entidades.includes(escudo));
  assert.equal(tomarDano(mundo), 1);
  assert.equal(mundo.jogador.vida, 2);
});

test('R2.1 - com a proteção, receberDano devolve 0, a vida não muda e sai o evento "dano-evitado"', () => {
  const { mundo, escudo } = mundoComEscudo();
  const evitados = [];
  mundo.eventos.ouvir('dano-evitado', (dados) => evitados.push(dados));
  pegar(mundo, escudo);
  assert.equal(tomarDano(mundo), 0);
  assert.equal(mundo.jogador.vida, 3);
  assert.equal(evitados.length, 1);
});

test('R2.2 - a proteção vale para um dano só: o segundo, 1,1 s depois, tira vida', () => {
  const { mundo, escudo } = mundoComEscudo();
  pegar(mundo, escudo);
  assert.equal(tomarDano(mundo), 0);
  passar(mundo, 1.1);
  assert.equal(tomarDano(mundo), 1);
  assert.equal(mundo.jogador.vida, 2);
});

test('R3.1 - a proteção ainda vale 4,9 s depois da coleta e já acabou aos 5,1 s', () => {
  const aos4e9 = escudoPegoHa(4.9);
  assert.equal(tomarDano(aos4e9), 0);
  assert.equal(aos4e9.jogador.vida, 3);
  const aos5e1 = escudoPegoHa(5.1);
  assert.equal(tomarDano(aos5e1), 1);
  assert.equal(aos5e1.jogador.vida, 2);
});

test('R3.2 - outro escudo aos 3 s recomeça os 5 s sem acumular: anula o dano dos 6 s, não o dos 7,1 s, e sem dano já acabou aos 8,1 s', () => {
  const comDano = outroEscudoAos3s();
  passar(comDano, 3 - TRES_QUADROS);
  assert.equal(tomarDano(comDano), 0);
  assert.equal(comDano.jogador.vida, 3);
  passar(comDano, 1.1);
  assert.equal(tomarDano(comDano), 1);
  assert.equal(comDano.jogador.vida, 2);
  const semDano = outroEscudoAos3s();
  passar(semDano, 5.1 - TRES_QUADROS);
  assert.equal(tomarDano(semDano), 1);
  assert.equal(semDano.jogador.vida, 2);
});

test('R4.1 - cada partida nova tem um escudo de 16 × 16 px, coletável, em (72, 232)', () => {
  const jogo = jogoComEscudo();
  assert.deepEqual(escudosDe(jogo.mundo).map(caixaDe), [{ x: 72, y: 232, largura: 16, altura: 16, coletavel: true }]);
  jogo.novaPartida();
  assert.deepEqual(escudosDe(jogo.mundo).map(caixaDe), [{ x: 72, y: 232, largura: 16, altura: 16, coletavel: true }]);
});

test('R4.2 - a proteção de uma partida não passa para a partida seguinte', () => {
  const jogo = jogoComEscudo();
  const primeiroMundo = jogo.mundo;
  pegar(primeiroMundo, escudosDe(primeiroMundo)[0]);
  assert.equal(primeiroMundo.contarEntidades('escudo'), 0);
  jogo.novaPartida();
  passar(jogo.mundo, TRES_QUADROS);
  assert.equal(tomarDano(jogo.mundo), 1);
  assert.equal(jogo.mundo.jogador.vida, 2);
});

test('A1 - o escudo pego volta ao mesmo lugar 10 s depois, e não antes', () => {
  const { mundo, escudo } = mundoComEscudo();
  const lugar = caixaDe(escudo);
  pegar(mundo, escudo);
  passar(mundo, 9.8 - TRES_QUADROS);
  assert.equal(mundo.contarEntidades('escudo'), 0);
  passar(mundo, 0.4);
  assert.deepEqual(escudosDe(mundo).map(caixaDe), [lugar]);
});

test('A2 - o escudo que voltou dá a proteção de novo e, pego de novo, volta outra vez 10 s depois; cada escudo volta 10 s depois da sua própria coleta', () => {
  const { mundo, escudo } = mundoComEscudo();
  const lugar = { x: escudo.x, y: escudo.y };
  const outroLugar = noCentroDoPonto(mundo.sala.pontos('i')[6], 16);
  const outro = mundo.adicionarEntidade(criarEscudo(outroLugar.x, outroLugar.y));
  pegar(mundo, escudo);
  passar(mundo, 3 - TRES_QUADROS);
  pegar(mundo, outro);
  passar(mundo, 7.2 - TRES_QUADROS);
  assert.equal(escudosNoLugar(mundo, lugar).length, 1);
  assert.equal(escudosNoLugar(mundo, outroLugar).length, 0);
  pegar(mundo, escudosNoLugar(mundo, lugar)[0]);
  assert.equal(tomarDano(mundo), 0);
  assert.equal(mundo.jogador.vida, 3);
  passar(mundo, 3);
  assert.equal(escudosNoLugar(mundo, outroLugar).length, 1);
  assert.equal(escudosNoLugar(mundo, lugar).length, 0);
  passar(mundo, 7.2);
  assert.equal(escudosNoLugar(mundo, lugar).length, 1);
});
