import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doModulo, doNucleo, passar, QUADRO, quadros } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { retangulosSeTocam } = await doNucleo('colisao.js');
const { criarPerseguidor, instalar } = await doModulo('perseguidor');

const ORIGEM = { x: 420, y: 196 };
const PERTO = { x: 480, y: 276 };
const INICIO = { x: 36, y: 36 };
const ARREDONDAMENTO = 0.001;
const EXATO = 1e-6;

function mundoComPerseguidor(origem) {
  const mundo = criarMundo();
  const perseguidor = mundo.adicionarEntidade(criarPerseguidor(origem.x, origem.y));
  return { mundo, perseguidor };
}

function levarJogador(mundo, lugar) {
  mundo.jogador.x = lugar.x;
  mundo.jogador.y = lugar.y;
}

const posicao = (caixa) => ({ x: caixa.x, y: caixa.y });

function pertoDe(caixa, esperado, folgaX = 0.5, folgaY = folgaX) {
  const perto = Math.abs(caixa.x - esperado.x) <= folgaX && Math.abs(caixa.y - esperado.y) <= folgaY;
  assert.ok(perto, `posição ${caixa.x},${caixa.y}; esperado ${esperado.x},${esperado.y} (± ${folgaX}, ± ${folgaY})`);
}

const exatamente = (caixa, ponto) => Math.abs(caixa.x - ponto.x) <= EXATO && Math.abs(caixa.y - ponto.y) <= EXATO;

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

function nuncaTocaParede(mundo, caixa, segundos) {
  for (let i = 0; i < quadros(segundos); i += 1) {
    passar(mundo, QUADRO);
    const parede = mundo.sala.paredes.find((p) => retangulosSeTocam(caixa, p));
    assert.equal(parede, undefined, `tocou a parede em ${caixa.x},${caixa.y}`);
  }
}

function andouEmMeioSegundo(lugarDoJogador) {
  const { mundo, perseguidor } = mundoComPerseguidor(ORIGEM);
  levarJogador(mundo, lugarDoJogador);
  passar(mundo, 0.1);
  const antes = posicao(perseguidor);
  passar(mundo, 0.5);
  return { x: perseguidor.x - antes.x, y: perseguidor.y - antes.y };
}

function ouvirDanos(mundo) {
  const danos = [];
  mundo.eventos.ouvir('dano', (dados) => danos.push(dados));
  return danos;
}

const perseguidoresDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'perseguidor');

const ORIGEM_NO_CORREDOR = { x: 60, y: 40 };
const PRECISAO = 1e-6;

function puxar(mundo, perseguidor, segundos, aFrente) {
  for (let i = 0; i < quadros(segundos); i += 1) {
    levarJogador(mundo, { x: perseguidor.x + aFrente, y: perseguidor.y });
    passar(mundo, QUADRO);
  }
}

function exatamenteEm(caixa, ponto) {
  const certo = Math.abs(caixa.x - ponto.x) <= PRECISAO && Math.abs(caixa.y - ponto.y) <= PRECISAO;
  assert.ok(certo, `posição ${caixa.x},${caixa.y}; esperado ${ponto.x},${ponto.y} (± ${PRECISAO})`);
}

const distanciaDaOrigem = (caixa) => Math.hypot(caixa.x - ORIGEM_NO_CORREDOR.x, caixa.y - ORIGEM_NO_CORREDOR.y);

function noLimiteDaOrigem(caixa) {
  const longe = distanciaDaOrigem(caixa);
  assert.ok(longe >= 198.5 && longe <= 200 + ARREDONDAMENTO, `parou a ${longe} px da origem`);
}

test('R1.1 - com o jogador a 100 px ou a 150 px, o perseguidor anda 35 px em 0,5 s em linha reta até ele', () => {
  pertoDe(andouEmMeioSegundo(PERTO), { x: 21, y: 28 });
  pertoDe(andouEmMeioSegundo({ x: ORIGEM.x + 150, y: ORIGEM.y }), { x: 35, y: 0 });
});

test('R1.2 - com uma parede no caminho, o perseguidor para encostado nela (y = 128), sem atravessar', () => {
  const { mundo, perseguidor } = mundoComPerseguidor({ x: 164, y: 132 });
  levarJogador(mundo, { x: 164, y: 68 });
  nuncaTocaParede(mundo, perseguidor, 1);
  pertoDe(perseguidor, { x: 164, y: 128 });
});

test('R2.1 - longe do jogador, o perseguidor volta à origem a 70 px/s, para exatamente nela e lá fica', () => {
  const { mundo, perseguidor } = mundoComPerseguidor(ORIGEM);
  levarJogador(mundo, PERTO);
  passar(mundo, 0.8);
  levarJogador(mundo, INICIO);
  passar(mundo, 3 * QUADRO);
  perseguidor.x += 0.3;
  perseguidor.y += 0.4;
  const volta = trilha(mundo, perseguidor, 1.6);
  const a = volta[quadros(0.1) - 1];
  const b = volta[quadros(0.6) - 1];
  const falta = Math.hypot(ORIGEM.x - a.x, ORIGEM.y - a.y);
  assert.ok(falta > 40, `o perseguidor precisava estar longe da origem, mas estava a ${falta} px`);
  pertoDe(b, { x: a.x + ((ORIGEM.x - a.x) * 35) / falta, y: a.y + ((ORIGEM.y - a.y) * 35) / falta });
  const menorX = Math.min(...volta.map((p) => p.x));
  const menorY = Math.min(...volta.map((p) => p.y));
  assert.ok(menorX >= ORIGEM.x - ARREDONDAMENTO && menorY >= ORIGEM.y - ARREDONDAMENTO, `passou da origem: ${menorX},${menorY}`);
  const chegada = volta.findIndex((p) => exatamente(p, ORIGEM));
  assert.ok(chegada >= 0 && chegada < quadros(1.1), `não chegou exatamente à origem em 1,1 s (quadro ${chegada})`);
  const saiu = volta.slice(chegada).find((p) => !exatamente(p, ORIGEM));
  assert.equal(saiu, undefined, `depois de chegar, saiu da origem para ${saiu?.x},${saiu?.y}`);
});

test('R2.2 - na origem, com o jogador a 170 px, o perseguidor não se mexe; e na volta não atravessa parede', () => {
  const parado = mundoComPerseguidor(ORIGEM);
  levarJogador(parado.mundo, { x: ORIGEM.x - 170, y: ORIGEM.y });
  const mexeu = trilha(parado.mundo, parado.perseguidor, 1).find((p) => !exatamente(p, ORIGEM));
  assert.equal(mexeu, undefined, `saiu da origem para ${mexeu?.x},${mexeu?.y}`);
  const voltando = mundoComPerseguidor(ORIGEM);
  levarJogador(voltando.mundo, PERTO);
  passar(voltando.mundo, 0.5);
  levarJogador(voltando.mundo, INICIO);
  passar(voltando.mundo, 3 * QUADRO);
  voltando.perseguidor.x = ORIGEM.x;
  voltando.perseguidor.y = 60;
  nuncaTocaParede(voltando.mundo, voltando.perseguidor, 1);
});

test('R3.1 - encostar no perseguidor tira 1 de vida, com ele como origem do dano', () => {
  const { mundo, perseguidor } = mundoComPerseguidor({ x: INICIO.x + 10, y: INICIO.y });
  levarJogador(mundo, INICIO);
  const danos = ouvirDanos(mundo);
  passar(mundo, 3 * QUADRO);
  assert.equal(mundo.jogador.vida, 2);
  assert.deepEqual(danos.filter((dano) => dano.origem === perseguidor).map((dano) => dano.quantidade), [1]);
});

test('R3.2 - encostado no perseguidor por 0,5 s, o jogador perde só 1 de vida', () => {
  const { mundo, perseguidor } = mundoComPerseguidor({ x: INICIO.x + 10, y: INICIO.y });
  levarJogador(mundo, INICIO);
  const danos = ouvirDanos(mundo);
  passar(mundo, 0.5);
  assert.equal(mundo.jogador.vida, 2);
  assert.equal(danos.filter((dano) => dano.origem === perseguidor).length, 1);
});

test('R4.1 - cada partida nova tem dois perseguidores de 24 × 24 px, nas origens (516, 132) e (100, 420)', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const perseguidores = perseguidoresDe(jogo.mundo);
  nosPontos(perseguidores, [{ x: 516, y: 132 }, { x: 100, y: 420 }]);
  assert.ok(perseguidores.every((p) => p.largura === 24 && p.altura === 24));
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('perseguidor'), 2);
});

test('R4.2 - com o jogador no início, os dois perseguidores da partida ficam parados nas origens', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  passar(jogo.mundo, 1);
  nosPontos(perseguidoresDe(jogo.mundo), [{ x: 516, y: 132 }, { x: 100, y: 420 }]);
});

test('A1 - perseguindo, o perseguidor para ao chegar a 200 px da origem, mesmo com o jogador a 100 px à frente dele', () => {
  const { mundo, perseguidor } = mundoComPerseguidor(ORIGEM_NO_CORREDOR);
  puxar(mundo, perseguidor, 2, 100);
  pertoDe(perseguidor, { x: 200, y: 40 });
  puxar(mundo, perseguidor, 2, 100);
  noLimiteDaOrigem(perseguidor);
  assert.ok(Math.abs(perseguidor.y - 40) <= PRECISAO, `saiu da linha: y = ${perseguidor.y}`);
});

test('A2 - no limite, o perseguidor fica parado com o jogador à frente, anda de novo para o lado da origem, para outra vez no limite e volta à origem quando o jogador se afasta', () => {
  const { mundo, perseguidor } = mundoComPerseguidor(ORIGEM_NO_CORREDOR);
  puxar(mundo, perseguidor, 4, 100);
  const noLimite = posicao(perseguidor);
  puxar(mundo, perseguidor, 0.5, 100);
  exatamenteEm(perseguidor, noLimite);
  puxar(mundo, perseguidor, 0.5, -100);
  pertoDe(perseguidor, { x: noLimite.x - 35, y: 40 });
  puxar(mundo, perseguidor, 1, 100);
  noLimiteDaOrigem(perseguidor);
  levarJogador(mundo, { x: 560, y: 40 });
  passar(mundo, 4);
  exatamenteEm(perseguidor, ORIGEM_NO_CORREDOR);
});
