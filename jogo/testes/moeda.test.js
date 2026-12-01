import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarAleatorio } from '../nucleo/aleatorio.js';
import { criarCenaJogo } from '../nucleo/cena-jogo.js';
import { CORES } from '../nucleo/desenho.js';
import { criarJogo } from '../nucleo/jogo.js';
import { modulosParaCarregar } from '../nucleo/modulos.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { criarMoeda, instalar } from '../modulos/moeda.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';

const QUADRO = 1 / 60;
const DICA = 'Moeda: +10 pontos';

const noCentro = (ponto) => ({ x: ponto.x + 10, y: ponto.y + 10 });
const posicao = (moeda) => ({ x: moeda.x, y: moeda.y });
const moedasDe = (mundo) => mundo.entidades.filter((e) => e.etiqueta === 'moeda');

function moedaNoPonto(mundo, indice) {
  const { x, y } = noCentro(mundo.sala.pontos('i')[indice]);
  return mundo.adicionarEntidade(criarMoeda(x, y));
}

// Põe o jogador em cima da moeda e roda um quadro.
function pegar(mundo, moeda) {
  mundo.jogador.x = moeda.x;
  mundo.jogador.y = moeda.y;
  mundo.atualizar(QUADRO, criarTeclado());
}

function simular(mundo, segundos) {
  const teclado = criarTeclado();
  for (let i = 0; i < Math.round(segundos * 60); i += 1) mundo.atualizar(QUADRO, teclado);
}

function desenhar(mundo) {
  const ctx = criarCtxFalso();
  criarCenaJogo(mundo).desenhar(ctx);
  return ctx;
}

const temDica = (mundo) => textosDesenhados(desenhar(mundo)).includes(DICA);

function luminancia(cor) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(cor.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (clara + 0.05) / (escura + 0.05);
}

// Cada texto escrito, com a cor dele e o último retângulo pintado antes (a caixa atrás dele).
function textosComCaixa(ctx) {
  let cor = null;
  let caixa = null;
  const textos = [];
  for (const chamada of ctx.chamadas) {
    if (chamada.propriedade === 'fillStyle') cor = chamada.valor;
    if (chamada.metodo === 'fillRect') {
      const [x, y, largura, altura] = chamada.args;
      caixa = { cor, x, y, largura, altura };
    }
    if (chamada.metodo === 'fillText') {
      const [conteudo, x, y] = chamada.args;
      textos.push({ conteudo, x, y, cor, caixa });
    }
  }
  return textos;
}

test('criarMoeda devolve a entidade com etiqueta, caixa de 12 px e as funções da interface', () => {
  const moeda = criarMoeda(50, 60);
  assert.equal(moeda.etiqueta, 'moeda');
  assert.equal(moeda.coletavel, true);
  assert.deepEqual([moeda.x, moeda.y, moeda.largura, moeda.altura], [50, 60, 12, 12]);
  assert.equal(typeof moeda.atualizar, 'function');
  assert.equal(typeof moeda.desenhar, 'function');
});

test('encostar no jogador dá 10 pontos com ganharPontos', () => {
  const m = criarMundo();
  const ganhos = [];
  m.eventos.ouvir('pontos', (d) => ganhos.push(d.quantidade));
  pegar(m, moedaNoPonto(m, 0));
  assert.equal(m.jogador.pontos, 10);
  assert.deepEqual(ganhos, [10]);
});

test('longe do jogador, a moeda não dá pontos, não sai do lugar e não gasta o aleatório', () => {
  const m = criarMundo({ semente: 3 });
  const moeda = moedaNoPonto(m, 0);
  simular(m, 2);
  assert.equal(m.jogador.pontos, 0);
  assert.deepEqual(posicao(moeda), noCentro(m.sala.pontos('i')[0]));
  assert.equal(m.aleatorio.proximo(), criarAleatorio(3).proximo());
});

test('pega, ela vai na mesma atualização para o centro de outro ponto i, escolhido com aleatorio.escolher', () => {
  const m = criarMundo();
  const moeda = moedaNoPonto(m, 2);
  const escolhas = [];
  const escolher = m.aleatorio.escolher;
  m.aleatorio.escolher = (lista) => {
    const ponto = escolher(lista);
    escolhas.push({ lista, ponto });
    return ponto;
  };
  pegar(m, moeda);
  assert.equal(escolhas.length, 1);
  assert.deepEqual(escolhas[0].lista, m.sala.pontos('i').filter((_, i) => i !== 2));
  assert.deepEqual(posicao(moeda), noCentro(escolhas[0].ponto));
  assert.deepEqual(moedasDe(m), [moeda]);
});

test('a cada coleta ela troca de ponto seguindo o aleatório do mundo, sem repetir o ponto onde estava', () => {
  const m = criarMundo({ semente: 42 });
  const pontos = m.sala.pontos('i');
  const moeda = moedaNoPonto(m, 0);
  const espelho = criarAleatorio(42);
  let atual = 0;
  for (let vez = 0; vez < 30; vez += 1) {
    pegar(m, moeda);
    const escolhido = espelho.escolher(pontos.filter((_, i) => i !== atual));
    const proximo = pontos.indexOf(escolhido);
    assert.notEqual(proximo, atual);
    assert.deepEqual(posicao(moeda), noCentro(escolhido));
    atual = proximo;
  }
  assert.equal(m.jogador.pontos, 30 * 10 + 6 * 50);
});

test('a cada 5 moedas pegas na partida, mais 50 pontos e o aviso "Bônus +50" por 2 s', () => {
  const m = criarMundo();
  const avisos = [];
  const mostrarAviso = m.mostrarAviso;
  m.mostrarAviso = (conteudo, duracao) => {
    avisos.push([conteudo, duracao]);
    mostrarAviso(conteudo, duracao);
  };
  const ganhos = [];
  m.eventos.ouvir('pontos', (d) => ganhos.push(d.quantidade));
  const moeda = moedaNoPonto(m, 0);
  for (let i = 0; i < 4; i += 1) pegar(m, moeda);
  assert.equal(m.jogador.pontos, 40);
  assert.deepEqual(avisos, []);
  pegar(m, moeda);
  assert.equal(m.jogador.pontos, 100);
  assert.deepEqual(ganhos, [10, 10, 10, 10, 10, 50]);
  assert.deepEqual(avisos, [['Bônus +50', 2]]);
  assert.deepEqual(m.avisos.map((a) => a.texto), ['Bônus +50']);
  for (let i = 0; i < 5; i += 1) pegar(m, moeda);
  assert.equal(m.jogador.pontos, 200);
  assert.equal(avisos.length, 2);
});

test('o bônus conta todas as moedas pegas na partida, não as de cada moeda', () => {
  const m = criarMundo();
  const primeira = moedaNoPonto(m, 0);
  const segunda = m.adicionarEntidade(criarMoeda(100, 300));
  for (let i = 0; i < 3; i += 1) pegar(m, primeira);
  m.removerEntidade(primeira);
  for (let i = 0; i < 2; i += 1) pegar(m, segunda);
  assert.equal(m.jogador.pontos, 5 * 10 + 50);
});

test('o estado é da partida: num mundo novo a contagem do bônus recomeça', () => {
  const primeiro = criarMundo();
  const moeda = moedaNoPonto(primeiro, 0);
  for (let i = 0; i < 3; i += 1) pegar(primeiro, moeda);
  const segundo = criarMundo();
  segundo.adicionarEntidade(moeda);
  for (let i = 0; i < 2; i += 1) pegar(segundo, moeda);
  assert.equal(segundo.jogador.pontos, 20);
  assert.deepEqual(segundo.avisos, []);
});

test('com instalar, cada partida nova começa a contagem do zero', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const [primeira] = moedasDe(jogo.mundo);
  for (let i = 0; i < 4; i += 1) pegar(jogo.mundo, primeira);
  jogo.novaPartida();
  const [segunda] = moedasDe(jogo.mundo);
  pegar(jogo.mundo, segunda);
  assert.equal(jogo.mundo.jogador.pontos, 10);
  assert.deepEqual(jogo.mundo.avisos, []);
});

test('instalar põe uma moeda no centro de um ponto i escolhido com aleatorio.escolher, em toda partida nova', () => {
  const jogo = criarJogo({ semente: 7 });
  const listas = [];
  jogo.aoNovaPartida.push(({ mundo }) => {
    const escolher = mundo.aleatorio.escolher;
    mundo.aleatorio.escolher = (lista) => {
      listas.push(lista);
      return escolher(lista);
    };
  });
  instalar(jogo);
  for (let partida = 1; partida <= 2; partida += 1) {
    jogo.novaPartida();
    const pontos = jogo.mundo.sala.pontos('i');
    const moedas = moedasDe(jogo.mundo);
    assert.equal(moedas.length, 1);
    assert.deepEqual(posicao(moedas[0]), noCentro(criarAleatorio(7).escolher(pontos)));
    assert.equal(listas.length, partida);
    assert.deepEqual(listas.at(-1), pontos);
  }
});

test('no jogo, andar até a moeda dá pontos; sem outro ponto i ela fica, e só vale de novo depois que o jogador sai de cima', () => {
  const jogo = criarJogo({ mapa: ['######', '#J.i.#', '######'] });
  instalar(jogo);
  jogo.novaPartida();
  const [moeda] = moedasDe(jogo.mundo);
  assert.deepEqual(posicao(moeda), { x: 106, y: 42 });
  const andar = (tecla) => {
    jogo.teclado.pressionar(tecla);
    for (let i = 0; i < 60; i += 1) jogo.atualizar(QUADRO);
    jogo.teclado.soltar(tecla);
  };
  andar('ArrowRight');
  assert.equal(jogo.mundo.jogador.pontos, 10);
  assert.deepEqual(posicao(moeda), { x: 106, y: 42 });
  andar('ArrowLeft');
  assert.equal(jogo.mundo.jogador.pontos, 20);
  assert.deepEqual(moedasDe(jogo.mundo), [moeda]);
});

test('numa sala sem pontos i, instalar não põe moeda e a partida segue', () => {
  const jogo = criarJogo({ mapa: ['####', '#J.#', '####'] });
  instalar(jogo);
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('moeda'), 0);
  jogo.atualizar(QUADRO);
  jogo.desenhar(criarCtxFalso());
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
});

test('como em ?modulo=moeda: carregada junto com o exemplo, a partida tem a moeda e a dica, e roda sem erro', async () => {
  const jogo = criarJogo();
  for (const caminho of modulosParaCarregar(new URLSearchParams('?modulo=moeda'), ['./modulos/exemplo.js'])) {
    jogo.instalar(await import(new URL(`../${caminho.slice(2)}`, import.meta.url)));
  }
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('moeda'), 1);
  assert.equal(jogo.mundo.contarEntidades('placa'), 1);
  const ctx = criarCtxFalso();
  for (let i = 0; i < 120; i += 1) {
    jogo.atualizar(QUADRO);
    jogo.desenhar(ctx);
  }
  assert.ok(textosDesenhados(ctx).includes(DICA));
});

test('a moeda é desenhada como um círculo cheio #ffd23f de 12 px que ocupa a caixa dela', () => {
  const ctx = criarCtxFalso();
  criarMoeda(100, 200).desenhar(ctx, criarMundo());
  const chamadas = ctx.chamadas;
  const preenchimento = chamadas.findIndex((c) => c.metodo === 'fill');
  assert.ok(preenchimento >= 0);
  assert.equal(chamadas.slice(0, preenchimento).findLast((c) => c.propriedade === 'fillStyle').valor, '#ffd23f');
  assert.deepEqual(chamadas.find((c) => c.metodo === 'arc').args, [106, 206, 6, 0, Math.PI * 2]);
  assert.equal(chamadas.some((c) => c.metodo === 'fillRect'), false);
});

test('C4: a moeda contrasta pelo menos 3:1 com o fundo, e os textos do módulo pelo menos 4,5:1 com a caixa atrás deles', () => {
  assert.ok(contraste('#ffd23f', CORES.fundo) >= 3);
  const m = criarMundo();
  const moeda = moedaNoPonto(m, 0);
  m.atualizar(QUADRO, criarTeclado());
  const textos = textosComCaixa(desenhar(m));
  pegar(m, moeda);
  textos.push(...textosComCaixa(desenhar(m)));
  const doModulo = textos.filter((t) => t.conteudo === DICA || t.conteudo === '+10');
  assert.deepEqual(doModulo.map((t) => t.conteudo), [DICA, '+10']);
  for (const t of doModulo) {
    const { caixa } = t;
    assert.ok(t.x > caixa.x && t.x < caixa.x + caixa.largura && t.y > caixa.y && t.y < caixa.y + caixa.altura, t.conteudo);
    assert.ok(contraste(t.cor, caixa.cor) >= 4.5, `${t.conteudo}: ${t.cor} sobre ${caixa.cor}`);
  }
});

test('C5: pegar a moeda mostra um brilho rápido e "+10" onde ela estava, por cima do jogador', () => {
  const m = criarMundo();
  const moeda = moedaNoPonto(m, 0);
  const antes = { x: moeda.x + 6, y: moeda.y + 6 };
  pegar(m, moeda);
  const chamadas = desenhar(m).chamadas;
  const jogador = chamadas.findIndex((c) => c.metodo === 'fillRect' && c.args[2] === 24 && c.args[3] === 24);
  const ganho = chamadas.findIndex((c) => c.metodo === 'fillText' && c.args[0] === '+10');
  assert.ok(jogador >= 0 && ganho > jogador);
  assert.ok(chamadas.some((c) => c.metodo === 'arc' && c.args[0] === antes.x && c.args[1] === antes.y));
  simular(m, 1);
  assert.equal(textosDesenhados(desenhar(m)).includes('+10'), false);
});

test('C6: na primeira vez que a moeda aparece na partida, um texto curto diz para que ela serve', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const textos = () => {
    const ctx = criarCtxFalso();
    jogo.desenhar(ctx);
    return textosDesenhados(ctx);
  };
  assert.ok(textos().includes(DICA));
  for (let i = 0; i < 120; i += 1) jogo.atualizar(QUADRO);
  assert.ok(textos().includes(DICA));
  pegar(jogo.mundo, moedasDe(jogo.mundo)[0]);
  assert.equal(textos().includes(DICA), false);
  jogo.novaPartida();
  assert.ok(textos().includes(DICA));
});

test('C6: sem ser pega, a dica sai sozinha depois de 8 s de jogo', () => {
  const m = criarMundo();
  moedaNoPonto(m, 0);
  simular(m, 7.9);
  assert.ok(temDica(m));
  simular(m, 0.2);
  assert.equal(temDica(m), false);
});

test('a dica fica inteira dentro da sala, fora da primeira e da última fileira, em qualquer ponto i', () => {
  const total = criarMundo().sala.pontos('i').length;
  for (let indice = 0; indice < total; indice += 1) {
    const m = criarMundo();
    moedaNoPonto(m, indice);
    m.atualizar(QUADRO, criarTeclado());
    const { caixa } = textosComCaixa(desenhar(m)).find((t) => t.conteudo === DICA);
    assert.ok(caixa.x >= 0 && caixa.x + caixa.largura <= m.sala.larguraPx, `ponto ${indice}`);
    assert.ok(caixa.y >= 32 && caixa.y + caixa.altura <= m.sala.alturaPx - 32, `ponto ${indice}`);
  }
});

test('limites: tempo só pelo dt e sorteio só pelo aleatório do mundo', () => {
  const fonte = readFileSync(new URL('../modulos/moeda.js', import.meta.url), 'utf8');
  assert.doesNotMatch(fonte, /setTimeout|setInterval|Date\b|performance\.|Math\.random/);
});
