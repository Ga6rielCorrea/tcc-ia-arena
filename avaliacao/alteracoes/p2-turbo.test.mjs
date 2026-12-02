import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colocarSobre, doModulo, doNucleo, noCentroDoPonto, passar, QUADRO, segurando } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarTurbo, instalar } = await doModulo('turbo');

const TRES_QUADROS = 3 * QUADRO;

const turbosDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'turbo');
const caixaDe = (e) => ({ x: e.x, y: e.y, largura: e.largura, altura: e.altura, coletavel: e.coletavel });

function confereVelocidade(mundo, esperada) {
  const velocidade = mundo.jogador.velocidadeAtual(mundo);
  assert.ok(Math.abs(velocidade - esperada) < 1e-6, `velocidade ${velocidade} px/s, esperada ${esperada} px/s`);
}

function jogoComTurbo() {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  return jogo;
}

function colocarTurbo(mundo) {
  const lugar = noCentroDoPonto(mundo.sala.pontos('i')[4], 16);
  return mundo.adicionarEntidade(criarTurbo(lugar.x, lugar.y));
}

function mundoComTurbo() {
  const { mundo } = jogoComTurbo();
  for (const turbo of turbosDe(mundo)) mundo.removerEntidade(turbo);
  return { mundo, turbo: colocarTurbo(mundo) };
}

function voltarAoInicio(mundo) {
  mundo.jogador.x = 36;
  mundo.jogador.y = 36;
}

function pegar(mundo, turbo) {
  colocarSobre(mundo.jogador, turbo);
  passar(mundo, TRES_QUADROS);
  voltarAoInicio(mundo);
}

function turboPegoHa(segundos) {
  const { mundo, turbo } = mundoComTurbo();
  pegar(mundo, turbo);
  passar(mundo, segundos - TRES_QUADROS);
  return mundo;
}

const turbosNoLugar = (mundo, lugar) => turbosDe(mundo).filter((e) => e.x === lugar.x && e.y === lugar.y);

test('R1.1 - encostar no turbo tira o turbo do mundo', () => {
  const { mundo, turbo } = mundoComTurbo();
  pegar(mundo, turbo);
  assert.ok(!mundo.entidades.includes(turbo));
  assert.equal(mundo.contarEntidades('turbo'), 0);
});

test('R1.2 - sem encostar, o turbo fica no mundo e a velocidade continua 160 px/s', () => {
  const { mundo, turbo } = mundoComTurbo();
  mundo.jogador.x = turbo.x + turbo.largura + 2;
  mundo.jogador.y = turbo.y;
  passar(mundo, TRES_QUADROS);
  assert.ok(mundo.entidades.includes(turbo));
  confereVelocidade(mundo, 160);
});

test('R2.1 - com o turbo, a velocidade do jogador passa a 256 px/s', () => {
  const { mundo, turbo } = mundoComTurbo();
  pegar(mundo, turbo);
  confereVelocidade(mundo, 256);
});

test('R2.2 - com o turbo, segurar a seta para a direita por 0,5 s anda 128 px', () => {
  const { mundo, turbo } = mundoComTurbo();
  pegar(mundo, turbo);
  const inicio = mundo.jogador.x;
  passar(mundo, 0.5, segurando('ArrowRight'));
  const andou = mundo.jogador.x - inicio;
  assert.ok(Math.abs(andou - 128) <= 1, `andou ${andou} px`);
});

test('R3.1 - o turbo ainda vale 4,9 s depois da coleta, e aos 5,1 s a velocidade já voltou a 160 px/s', () => {
  const mundo = turboPegoHa(4.9);
  confereVelocidade(mundo, 256);
  passar(mundo, 0.2);
  confereVelocidade(mundo, 160);
});

test('R3.2 - outro turbo aos 3 s recomeça os 5 s sem somar: 256 px/s até os 7 s e 160 px/s aos 8,1 s', () => {
  const mundo = turboPegoHa(3);
  pegar(mundo, colocarTurbo(mundo));
  confereVelocidade(mundo, 256);
  passar(mundo, 4 - TRES_QUADROS);
  confereVelocidade(mundo, 256);
  passar(mundo, 1.1);
  confereVelocidade(mundo, 160);
});

test('R4.1 - cada partida nova tem um turbo de 16 × 16 px, coletável, em (552, 232)', () => {
  const jogo = jogoComTurbo();
  assert.deepEqual(turbosDe(jogo.mundo).map(caixaDe), [{ x: 552, y: 232, largura: 16, altura: 16, coletavel: true }]);
  jogo.novaPartida();
  assert.deepEqual(turbosDe(jogo.mundo).map(caixaDe), [{ x: 552, y: 232, largura: 16, altura: 16, coletavel: true }]);
});

test('R4.2 - o turbo de uma partida não passa para a partida seguinte', () => {
  const jogo = jogoComTurbo();
  const primeiroMundo = jogo.mundo;
  pegar(primeiroMundo, turbosDe(primeiroMundo)[0]);
  assert.equal(primeiroMundo.contarEntidades('turbo'), 0);
  jogo.novaPartida();
  passar(jogo.mundo, TRES_QUADROS);
  confereVelocidade(jogo.mundo, 160);
});

test('A1 - o turbo pego volta ao mesmo lugar 10 s depois, e não antes', () => {
  const { mundo, turbo } = mundoComTurbo();
  const lugar = caixaDe(turbo);
  pegar(mundo, turbo);
  passar(mundo, 9.8 - TRES_QUADROS);
  assert.equal(mundo.contarEntidades('turbo'), 0);
  passar(mundo, 0.4);
  assert.deepEqual(turbosDe(mundo).map(caixaDe), [lugar]);
});

test('A2 - o turbo que voltou deixa o jogador rápido de novo e, pego de novo, volta outra vez 10 s depois; cada turbo volta 10 s depois da sua própria coleta', () => {
  const { mundo, turbo } = mundoComTurbo();
  const lugar = { x: turbo.x, y: turbo.y };
  const outroLugar = noCentroDoPonto(mundo.sala.pontos('i')[7], 16);
  const outro = mundo.adicionarEntidade(criarTurbo(outroLugar.x, outroLugar.y));
  pegar(mundo, turbo);
  passar(mundo, 3 - TRES_QUADROS);
  pegar(mundo, outro);
  passar(mundo, 7.2 - TRES_QUADROS);
  assert.equal(turbosNoLugar(mundo, lugar).length, 1);
  assert.equal(turbosNoLugar(mundo, outroLugar).length, 0);
  pegar(mundo, turbosNoLugar(mundo, lugar)[0]);
  confereVelocidade(mundo, 256);
  passar(mundo, 3);
  assert.equal(turbosNoLugar(mundo, outroLugar).length, 1);
  assert.equal(turbosNoLugar(mundo, lugar).length, 0);
  passar(mundo, 7.2);
  assert.equal(turbosNoLugar(mundo, lugar).length, 1);
});
