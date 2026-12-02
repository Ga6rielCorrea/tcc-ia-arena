import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosCom, colocarSobre, doModulo, doNucleo, noCentroDoPonto, passar } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { criarMoeda, instalar } = await doModulo('moeda');

const centrosDosPontos = (mundo) => mundo.sala.pontos('i').map((ponto) => noCentroDoPonto(ponto, 12));
const estaNoCentroDeUmPonto = (mundo, caixa) => centrosDosPontos(mundo).some((p) => p.x === caixa.x && p.y === caixa.y);

function mundoComMoeda() {
  const mundo = criarMundo();
  const [primeiro] = centrosDosPontos(mundo);
  const moeda = mundo.adicionarEntidade(criarMoeda(primeiro.x, primeiro.y));
  return { mundo, moeda };
}

function coletar(mundo, moeda) {
  colocarSobre(mundo.jogador, moeda);
  passar(mundo, 1 / 60);
}

function voltarAoInicio(mundo) {
  mundo.jogador.x = 36;
  mundo.jogador.y = 36;
}

function esperar(mundo, segundos) {
  voltarAoInicio(mundo);
  passar(mundo, segundos);
}

test('R1.1 - encostar na moeda dá 10 pontos ao jogador, mesmo encostando só na beirada dela', () => {
  const { mundo, moeda } = mundoComMoeda();
  const ganhos = [];
  mundo.eventos.ouvir('pontos', (dados) => ganhos.push(dados.quantidade));
  coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 10);
  assert.deepEqual(ganhos, [10]);
  const outro = mundoComMoeda();
  outro.mundo.jogador.x = outro.moeda.x + outro.moeda.largura - 3;
  outro.mundo.jogador.y = outro.moeda.y;
  passar(outro.mundo, 1 / 60);
  assert.equal(outro.mundo.jogador.pontos, 10, 'encostando 3 px na beirada da moeda');
});

test('R1.2 - sem encostar, a moeda não dá pontos', () => {
  const { mundo, moeda } = mundoComMoeda();
  mundo.jogador.x = moeda.x + moeda.largura + 2;
  mundo.jogador.y = moeda.y;
  passar(mundo, 10 / 60);
  assert.equal(mundo.jogador.pontos, 0);
});

test('R2.1 - depois da coleta, a moeda vai para o centro do ponto i escolhido por mundo.aleatorio.escolher entre os outros pontos, e continua no mundo', () => {
  const { mundo, moeda } = mundoComMoeda();
  const antes = { x: moeda.x, y: moeda.y };
  const listas = [];
  mundo.aleatorio.escolher = (lista) => {
    listas.push(lista);
    return lista[lista.length - 1];
  };
  coletar(mundo, moeda);
  assert.equal(listas.length, 1, 'mundo.aleatorio.escolher não foi usado uma vez na coleta');
  const [lista] = listas;
  const escolhido = noCentroDoPonto(lista[lista.length - 1], 12);
  assert.deepEqual({ x: moeda.x, y: moeda.y }, escolhido);
  assert.ok(lista.every((p) => mundo.sala.pontos('i').some((q) => q.x === p.x && q.y === p.y)), 'a lista tem algo que não é ponto i');
  assert.ok(!lista.some((p) => noCentroDoPonto(p, 12).x === antes.x && noCentroDoPonto(p, 12).y === antes.y), 'a lista tem o ponto onde a moeda estava');
  assert.ok(mundo.entidades.includes(moeda));
});

test('R2.2 - em 10 coletas seguidas, a moeda nunca fica no mesmo ponto e continua sendo uma só', () => {
  const { mundo, moeda } = mundoComMoeda();
  for (let i = 1; i <= 10; i += 1) {
    const antes = { x: moeda.x, y: moeda.y };
    coletar(mundo, moeda);
    assert.ok(estaNoCentroDeUmPonto(mundo, moeda), `coleta ${i}: posição ${moeda.x},${moeda.y}`);
    assert.notDeepEqual({ x: moeda.x, y: moeda.y }, antes, `coleta ${i}`);
  }
  assert.equal(mundo.contarEntidades('moeda'), 1);
});

test('R3.1 - cada partida nova tem exatamente uma moeda', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('moeda'), 1);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('moeda'), 1);
});

test('R3.2 - a moeda da partida começa no centro do ponto i escolhido por mundo.aleatorio.escolher, com 12 × 12 px e coletável', () => {
  const jogo = criarJogo();
  let escolhido = null;
  jogo.aoNovaPartida.push((j) => {
    j.mundo.aleatorio.escolher = (lista) => {
      escolhido = lista[lista.length - 1];
      return escolhido;
    };
  });
  instalar(jogo);
  jogo.novaPartida();
  const [moeda] = jogo.mundo.entidades.filter((e) => e.etiqueta === 'moeda');
  assert.ok(escolhido, 'mundo.aleatorio.escolher não foi usado');
  assert.deepEqual({ x: moeda.x, y: moeda.y }, noCentroDoPonto(escolhido, 12));
  assert.deepEqual({ largura: moeda.largura, altura: moeda.altura, coletavel: moeda.coletavel }, { largura: 12, altura: 12, coletavel: true });
});

test('R4.1 - a quinta moeda dá 50 pontos a mais e o aviso "Bônus +50" por 2 s', () => {
  const { mundo, moeda } = mundoComMoeda();
  for (let i = 0; i < 5; i += 1) coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 100);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 1);
  voltarAoInicio(mundo);
  passar(mundo, 1.85);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 1);
  passar(mundo, 0.3);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 0);
});

test('R4.2 - quatro moedas não dão bônus, e dez moedas dão dois bônus', () => {
  const { mundo, moeda } = mundoComMoeda();
  for (let i = 0; i < 4; i += 1) coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 40);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 0);
  for (let i = 0; i < 6; i += 1) coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 200);
});

test('A1 - mais de 4 s depois da moeda anterior, a contagem do bônus recomeça, e a moeda conta como a primeira de uma nova sequência', () => {
  const { mundo, moeda } = mundoComMoeda();
  for (let i = 0; i < 4; i += 1) coletar(mundo, moeda);
  esperar(mundo, 4.2);
  coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 50);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 0);
  for (let i = 0; i < 3; i += 1) coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 80);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 0);
  coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 140);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 1);
});

test('A2 - cada espera de mais de 4 s recomeça a sequência, e com 3,8 s entre uma moeda e a seguinte a sequência continua até o bônus na quinta moeda dela', () => {
  const { mundo, moeda } = mundoComMoeda();
  coletar(mundo, moeda);
  coletar(mundo, moeda);
  esperar(mundo, 4.2);
  coletar(mundo, moeda);
  coletar(mundo, moeda);
  esperar(mundo, 4.2);
  coletar(mundo, moeda);
  for (let i = 0; i < 3; i += 1) {
    esperar(mundo, 3.8);
    coletar(mundo, moeda);
  }
  assert.equal(mundo.jogador.pontos, 80);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 0);
  esperar(mundo, 3.8);
  coletar(mundo, moeda);
  assert.equal(mundo.jogador.pontos, 140);
  assert.equal(avisosCom(mundo, 'Bônus +50').length, 1);
});
