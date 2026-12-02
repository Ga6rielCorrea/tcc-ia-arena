import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colocarSobre, doModulo, doNucleo, passar, QUADRO, quadros } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { criarPatrulheiro, instalar } = await doModulo('patrulheiro');

const ARREDONDAMENTO = 0.001;
const EXATO = 1e-6;

function mundoComPatrulheiro(rota) {
  const mundo = criarMundo();
  const patrulheiro = mundo.adicionarEntidade(criarPatrulheiro(rota));
  return { mundo, patrulheiro };
}

const posicao = (caixa) => ({ x: caixa.x, y: caixa.y });

function pertoDe(caixa, esperado, folgaX = 0.5, folgaY = folgaX) {
  const perto = Math.abs(caixa.x - esperado.x) <= folgaX && Math.abs(caixa.y - esperado.y) <= folgaY;
  assert.ok(perto, `posição ${caixa.x},${caixa.y}; esperado ${esperado.x},${esperado.y} (± ${folgaX}, ± ${folgaY})`);
}

const exatamente = (caixa, ponto) => Math.abs(caixa.x - ponto.x) <= EXATO && Math.abs(caixa.y - ponto.y) <= EXATO;

function noPonto(caixa, ponto) {
  assert.ok(exatamente(caixa, ponto), `posição ${caixa.x},${caixa.y}; esperado ${ponto.x},${ponto.y} (± ${EXATO})`);
}

function nosPontos(entidades, pontos) {
  const lidas = entidades.map((e) => `${e.x},${e.y}`).join('; ');
  assert.equal(entidades.length, pontos.length, `posições ${lidas}`);
  for (const ponto of pontos) assert.ok(entidades.some((e) => exatamente(e, ponto)), `nenhum em ${ponto.x},${ponto.y}; posições ${lidas}`);
}

function trilha(mundo, caixa, segundos) {
  const pontos = [];
  for (let i = 0; i < quadros(segundos); i += 1) {
    passar(mundo, QUADRO);
    pontos.push(posicao(caixa));
  }
  return pontos;
}

function ouvirDanos(mundo) {
  const danos = [];
  mundo.eventos.ouvir('dano', (dados) => danos.push(dados));
  return danos;
}

function encostar(mundo, entidade) {
  const danos = ouvirDanos(mundo);
  colocarSobre(mundo.jogador, entidade);
  passar(mundo, 3 * QUADRO);
  return { vida: mundo.jogador.vida, danos: danos.filter((dano) => dano.origem === entidade).map((dano) => dano.quantidade) };
}

const patrulheirosDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'patrulheiro');

const PRECISAO = 1e-6;

function colocarJogadorEm(mundo, lugar) {
  mundo.jogador.x = lugar.x;
  mundo.jogador.y = lugar.y;
}

function exatamenteEm(caixa, ponto) {
  const certo = Math.abs(caixa.x - ponto.x) <= PRECISAO && Math.abs(caixa.y - ponto.y) <= PRECISAO;
  assert.ok(certo, `posição ${caixa.x},${caixa.y}; esperado ${ponto.x},${ponto.y} (± ${PRECISAO})`);
}

function andouEmX(mundo, patrulheiro) {
  passar(mundo, 0.1);
  const antes = patrulheiro.x;
  passar(mundo, 0.4);
  return patrulheiro.x - antes;
}

function confereAndou(andou, esperado) {
  assert.ok(Math.abs(andou - esperado) <= 0.5, `andou ${andou} px; esperado ${esperado} px (± 0.5)`);
}

test('R1.1 - em 0,5 s o patrulheiro anda 40 px em linha reta rumo ao ponto seguinte', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 196, y: 268 }]);
  noPonto(patrulheiro, { x: 100, y: 196 });
  passar(mundo, 0.5);
  pertoDe(patrulheiro, { x: 132, y: 220 });
});

test('R1.2 - o patrulheiro para exatamente no ponto seguinte, sem passar dele', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 127, y: 232 }]);
  const caminho = trilha(mundo, patrulheiro, 0.75);
  noPonto(patrulheiro, { x: 127, y: 232 });
  const maiorX = Math.max(...caminho.map((p) => p.x));
  const maiorY = Math.max(...caminho.map((p) => p.y));
  assert.ok(maiorX <= 127 + ARREDONDAMENTO && maiorY <= 232 + ARREDONDAMENTO, `passou do ponto: ${maiorX},${maiorY}`);
});

test('R2.1 - no ponto, o patrulheiro fica parado 0,5 s e depois segue para o ponto seguinte', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 180, y: 196 }, { x: 180, y: 292 }]);
  passar(mundo, 1.1);
  noPonto(patrulheiro, { x: 180, y: 196 });
  passar(mundo, 0.3);
  noPonto(patrulheiro, { x: 180, y: 196 });
  passar(mundo, 0.35);
  pertoDe(patrulheiro, { x: 180, y: 216 }, 0.5, 4);
});

test('R2.2 - depois do último ponto, o patrulheiro vai direto para o primeiro, sem voltar pelo caminho, e para nele', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 180, y: 196 }, { x: 180, y: 256 }]);
  passar(mundo, 2.5);
  noPonto(patrulheiro, { x: 180, y: 256 });
  passar(mundo, 0.75);
  pertoDe(patrulheiro, { x: 148, y: 232 }, 8);
  passar(mundo, 1);
  noPonto(patrulheiro, { x: 100, y: 196 });
});

test('R3.1 - encostar no patrulheiro, andando ou parado num ponto, tira 1 de vida, com ele como origem do dano', () => {
  const andando = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 516, y: 196 }]);
  assert.deepEqual(encostar(andando.mundo, andando.patrulheiro), { vida: 2, danos: [1] });
  const parado = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 140, y: 196 }]);
  passar(parado.mundo, 0.75);
  assert.deepEqual(encostar(parado.mundo, parado.patrulheiro), { vida: 2, danos: [1] });
});

test('R3.2 - encostado no patrulheiro por 0,5 s, o jogador perde só 1 de vida', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 100, y: 196 }, { x: 516, y: 196 }]);
  const danos = ouvirDanos(mundo);
  for (let i = 0; i < quadros(0.5); i += 1) {
    colocarSobre(mundo.jogador, patrulheiro);
    passar(mundo, QUADRO);
  }
  assert.equal(mundo.jogador.vida, 2);
  assert.equal(danos.filter((dano) => dano.origem === patrulheiro).length, 1);
});

test('R4.1 - cada partida nova tem dois patrulheiros de 24 × 24 px, cada um no começo da sua rota', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const patrulheiros = patrulheirosDe(jogo.mundo);
  nosPontos(patrulheiros, [{ x: 100, y: 196 }, { x: 324, y: 292 }]);
  assert.ok(patrulheiros.every((p) => p.largura === 24 && p.altura === 24));
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('patrulheiro'), 2);
});

test('R4.2 - os dois patrulheiros da partida percorrem as rotas pedidas, conferidos em 1 s e em 7,25 s', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const [a] = patrulheirosDe(jogo.mundo).filter((p) => exatamente(p, { x: 100, y: 196 }));
  const [b] = patrulheirosDe(jogo.mundo).filter((p) => exatamente(p, { x: 324, y: 292 }));
  assert.ok(a && b, 'falta um patrulheiro no começo de uma das rotas');
  passar(jogo.mundo, 1);
  pertoDe(a, { x: 180, y: 196 });
  pertoDe(b, { x: 324, y: 372 });
  passar(jogo.mundo, 6.25);
  pertoDe(a, { x: 392, y: 196 }, 4, 0.5);
  noPonto(b, { x: 548, y: 292 });
});

test('A1 - com o jogador a até 96 px, o patrulheiro anda a 120 px/s, com o jogador longe volta a 80 px/s, e acelera de novo quando o jogador volta para perto', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 232, y: 40 }, { x: 560, y: 40 }]);
  colocarJogadorEm(mundo, { x: patrulheiro.x + 26, y: 120 });
  confereAndou(andouEmX(mundo, patrulheiro), 48);
  colocarJogadorEm(mundo, { x: 36, y: 200 });
  confereAndou(andouEmX(mundo, patrulheiro), 32);
  colocarJogadorEm(mundo, { x: patrulheiro.x + 26, y: 120 });
  confereAndou(andouEmX(mundo, patrulheiro), 48);
});

test('A2 - mais rápido perto do jogador, o patrulheiro ainda para exatamente no ponto, fica 0,5 s parado e segue a 120 px/s', () => {
  const { mundo, patrulheiro } = mundoComPatrulheiro([{ x: 280, y: 40 }, { x: 339, y: 40 }]);
  colocarJogadorEm(mundo, { x: 300, y: 120 });
  const ida = trilha(mundo, patrulheiro, 0.6);
  exatamenteEm(patrulheiro, { x: 339, y: 40 });
  const maiorX = Math.max(...ida.map((p) => p.x));
  assert.ok(maiorX <= 339 + ARREDONDAMENTO, `passou do ponto: ${maiorX}`);
  passar(mundo, 0.3);
  exatamenteEm(patrulheiro, { x: 339, y: 40 });
  passar(mundo, 0.35);
  pertoDe(patrulheiro, { x: 309, y: 40 }, 4, 0.5);
});
