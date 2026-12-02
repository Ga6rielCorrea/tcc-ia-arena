import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosCom, colocarSobre, doModulo, doNucleo, noCentroDoPonto, passar } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { criarCoracao, instalar } = await doModulo('coracao');

function mundoComCoracao({ vida = 2 } = {}) {
  const mundo = criarMundo();
  const lugar = noCentroDoPonto(mundo.sala.pontos('i')[2], 12);
  const coracao = mundo.adicionarEntidade(criarCoracao(lugar.x, lugar.y));
  mundo.jogador.vida = vida;
  return { mundo, coracao };
}

function pegar(mundo, caixa) {
  colocarSobre(mundo.jogador, caixa);
  passar(mundo, 1 / 60);
}

function afastar(mundo) {
  mundo.jogador.x = 36;
  mundo.jogador.y = 36;
  passar(mundo, 1 / 60);
}

const coracoesDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'coracao');

function ouvirPontos(mundo) {
  const ganhos = [];
  mundo.eventos.ouvir('pontos', (dados) => ganhos.push(dados.quantidade));
  return ganhos;
}

test('R1.1 - encostar no coração cura exatamente 1 (de 2 para 3, e de 1 para 2)', () => {
  const { mundo, coracao } = mundoComCoracao();
  const curas = [];
  mundo.eventos.ouvir('cura', (dados) => curas.push(dados.quantidade));
  pegar(mundo, coracao);
  assert.equal(mundo.jogador.vida, 3);
  assert.deepEqual(curas, [1]);
  const outro = mundoComCoracao({ vida: 1 });
  pegar(outro.mundo, outro.coracao);
  assert.equal(outro.mundo.jogador.vida, 2);
});

test('R1.2 - o coração pego sai do mundo', () => {
  const { mundo, coracao } = mundoComCoracao();
  pegar(mundo, coracao);
  assert.equal(mundo.contarEntidades('coracao'), 0);
  assert.ok(!mundo.entidades.includes(coracao));
});

test('R2.1 - o coração volta ao mesmo lugar 8 s depois de pego, e não antes', () => {
  const { mundo, coracao } = mundoComCoracao();
  const lugar = { x: coracao.x, y: coracao.y };
  pegar(mundo, coracao);
  afastar(mundo);
  passar(mundo, 7.8);
  assert.equal(mundo.contarEntidades('coracao'), 0);
  passar(mundo, 0.3);
  const voltaram = coracoesDe(mundo);
  assert.equal(voltaram.length, 1);
  assert.deepEqual({ x: voltaram[0].x, y: voltaram[0].y }, lugar);
});

test('R2.2 - o coração que voltou pode ser pego de novo', () => {
  const { mundo, coracao } = mundoComCoracao({ vida: 1 });
  pegar(mundo, coracao);
  assert.equal(mundo.jogador.vida, 2);
  afastar(mundo);
  passar(mundo, 8.2);
  const [voltou] = coracoesDe(mundo);
  pegar(mundo, voltou);
  assert.equal(mundo.jogador.vida, 3);
  assert.equal(mundo.contarEntidades('coracao'), 0);
});

test('R3.1 - cada partida nova tem dois corações nos centros dos pontos i de índice 2 e 5', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  assert.deepEqual(coracoesDe(jogo.mundo).map((e) => `${e.x},${e.y}`).sort(), ['298,170', '298,362']);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('coracao'), 2);
});

test('R3.2 - um coração pego numa partida não volta na partida seguinte', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const primeiroMundo = jogo.mundo;
  primeiroMundo.jogador.vida = 2;
  pegar(primeiroMundo, coracoesDe(primeiroMundo)[0]);
  assert.equal(primeiroMundo.contarEntidades('coracao'), 1);
  jogo.novaPartida();
  passar(jogo.mundo, 9);
  assert.equal(jogo.mundo.contarEntidades('coracao'), 2);
});

test('R4.1 - com a vida cheia, o coração fica e aparece o aviso "Vida cheia" por 1 s', () => {
  const { mundo, coracao } = mundoComCoracao({ vida: 3 });
  pegar(mundo, coracao);
  assert.equal(mundo.jogador.vida, 3);
  assert.ok(mundo.entidades.includes(coracao));
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 1);
  afastar(mundo);
  passar(mundo, 0.75);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 1);
  passar(mundo, 0.4);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 0);
});

test('R4.2 - o aviso aparece uma vez a cada vez que o jogador começa a encostar', () => {
  const { mundo, coracao } = mundoComCoracao({ vida: 3 });
  colocarSobre(mundo.jogador, coracao);
  passar(mundo, 0.5);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 1);
  afastar(mundo);
  pegar(mundo, coracao);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 2);
});

test('A1 - com a vida cheia, começar a encostar no coração dá 5 pontos e o aviso "+5 pontos" por 1 s, sem repetir enquanto o jogador continua encostado', () => {
  const { mundo, coracao } = mundoComCoracao({ vida: 3 });
  const ganhos = ouvirPontos(mundo);
  colocarSobre(mundo.jogador, coracao);
  passar(mundo, 0.5);
  assert.deepEqual(ganhos, [5]);
  assert.equal(avisosCom(mundo, '+5 pontos').length, 1);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 1);
  assert.ok(mundo.entidades.includes(coracao));
  afastar(mundo);
  passar(mundo, 0.25);
  assert.equal(avisosCom(mundo, '+5 pontos').length, 1);
  passar(mundo, 0.4);
  assert.equal(avisosCom(mundo, '+5 pontos').length, 0);
  pegar(mundo, coracao);
  assert.deepEqual(ganhos, [5, 5]);
  const ferido = mundoComCoracao({ vida: 2 });
  pegar(ferido.mundo, ferido.coracao);
  assert.equal(ferido.mundo.jogador.vida, 3);
  assert.equal(ferido.mundo.jogador.pontos, 0);
});

test('A2 - cada coração dá os 5 pontos só nas 3 primeiras vezes com a vida cheia, e cada coração conta só as suas vezes', () => {
  const { mundo, coracao } = mundoComCoracao({ vida: 3 });
  const lugarDoOutro = noCentroDoPonto(mundo.sala.pontos('i')[5], 12);
  const outro = mundo.adicionarEntidade(criarCoracao(lugarDoOutro.x, lugarDoOutro.y));
  for (let i = 0; i < 3; i += 1) {
    pegar(mundo, coracao);
    afastar(mundo);
  }
  assert.equal(mundo.jogador.pontos, 15);
  passar(mundo, 1.2);
  pegar(mundo, coracao);
  assert.equal(mundo.jogador.pontos, 15);
  assert.equal(avisosCom(mundo, '+5 pontos').length, 0);
  assert.equal(avisosCom(mundo, 'Vida cheia').length, 1);
  afastar(mundo);
  pegar(mundo, outro);
  assert.equal(mundo.jogador.pontos, 20);
  assert.equal(avisosCom(mundo, '+5 pontos').length, 1);
});
