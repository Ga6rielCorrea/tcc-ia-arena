import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORES, desenharMundo } from '../nucleo/desenho.js';
import { criarJogo } from '../nucleo/jogo.js';
import { modulosParaCarregar } from '../nucleo/modulos.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { MODULOS } from '../modulos/lista.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';
import { criarPatrulheiro, instalar } from '../modulos/patrulheiro.js';

const QUADRO = 1 / 60;
const VERMELHO = '#e0503c';
const ROTA_RETA = [{ x: 100, y: 196 }, { x: 516, y: 196 }];
const ROTA_QUADRADA = [{ x: 324, y: 292 }, { x: 324, y: 420 }, { x: 548, y: 420 }, { x: 548, y: 292 }];

const perto = (a, b) => Math.abs(a - b) < 1e-6;
const posicao = (entidade) => ({ x: entidade.x, y: entidade.y });

// Avança o mundo quadro a quadro (1/60 s) até o instante pedido, contado desde a criação.
function criarRelogio(mundo) {
  const teclado = criarTeclado();
  let quadros = 0;
  return (segundos) => {
    const alvo = Math.round(segundos * 60);
    while (quadros < alvo) {
      mundo.atualizar(QUADRO, teclado);
      quadros += 1;
    }
  };
}

function comPatrulheiro(rota, opcoes) {
  const mundo = criarMundo(opcoes);
  const patrulheiro = mundo.adicionarEntidade(criarPatrulheiro(rota));
  return { mundo, patrulheiro, ate: criarRelogio(mundo) };
}

// Pinta numa grade os fillRect desenhados, para conferir a cor que ficou em cada pixel,
// e guarda os textos com a cor usada em cada um.
function rasterizar(desenhar) {
  const ctx = criarCtxFalso();
  desenhar(ctx);
  const pixels = new Map();
  const textos = [];
  let cor = null;
  for (const chamada of ctx.chamadas) {
    if (chamada.propriedade === 'fillStyle') cor = chamada.valor;
    if (chamada.metodo === 'fillText') {
      const [texto, x, y] = chamada.args;
      textos.push({ texto, x, y, cor });
    }
    if (chamada.metodo !== 'fillRect') continue;
    const [x, y, largura, altura] = chamada.args;
    for (let i = x; i < x + largura; i += 1) for (let j = y; j < y + altura; j += 1) pixels.set(`${i},${j}`, cor);
  }
  const corEm = (x, y) => pixels.get(`${Math.round(x)},${Math.round(y)}`) ?? null;
  const cores = (x0, y0, x1, y1) => {
    const achadas = new Set();
    for (let i = Math.round(x0); i <= Math.round(x1); i += 1) {
      for (let j = Math.round(y0); j <= Math.round(y1); j += 1) achadas.add(corEm(i, j));
    }
    return achadas;
  };
  return { ctx, textos, cor: corEm, cores, todas: new Set(pixels.values()) };
}

function desenharPainel(mundo) {
  return rasterizar((ctx) => {
    for (const camada of mundo.camadasHud) camada.desenhar?.(ctx, mundo);
  });
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (clara + 0.05) / (escura + 0.05);
}

test('criarPatrulheiro devolve a entidade em rota[0], com etiqueta e 24 × 24 px', () => {
  const patrulheiro = criarPatrulheiro(ROTA_RETA);
  assert.equal(patrulheiro.etiqueta, 'patrulheiro');
  assert.deepEqual(posicao(patrulheiro), { x: 100, y: 196 });
  assert.equal(patrulheiro.largura, 24);
  assert.equal(patrulheiro.altura, 24);
  assert.equal(typeof patrulheiro.atualizar, 'function');
  assert.equal(typeof patrulheiro.desenhar, 'function');
  assert.ok(!patrulheiro.solida);
});

test('a rota precisa de 2 ou mais pontos e não é alterada pelo patrulheiro', () => {
  assert.throws(() => criarPatrulheiro([{ x: 0, y: 0 }]), /2 ou mais pontos/);
  assert.throws(() => criarPatrulheiro(), /2 ou mais pontos/);
  const rota = [{ x: 100, y: 196 }, { x: 180, y: 196 }];
  const { ate } = comPatrulheiro(rota);
  ate(3);
  assert.deepEqual(rota, [{ x: 100, y: 196 }, { x: 180, y: 196 }]);
});

test('sai andando para rota[1] assim que é criado, a 80 px/s', () => {
  const { patrulheiro, ate } = comPatrulheiro(ROTA_RETA);
  assert.equal(patrulheiro.parado, false);
  ate(QUADRO);
  assert.ok(perto(patrulheiro.x, 100 + 80 / 60));
  ate(1);
  assert.ok(perto(patrulheiro.x, 180));
  assert.equal(patrulheiro.y, 196);
});

test('anda em linha reta também na diagonal', () => {
  const { patrulheiro, ate } = comPatrulheiro([{ x: 100, y: 260 }, { x: 160, y: 340 }]);
  ate(0.5);
  assert.ok(perto(patrulheiro.x, 124));
  assert.ok(perto(patrulheiro.y, 292));
});

test('para exatamente no ponto quando o passo alcançaria ou passaria dele', () => {
  const curta = comPatrulheiro([{ x: 100, y: 196 }, { x: 130, y: 196 }]);
  curta.mundo.atualizar(1, criarTeclado());
  assert.deepEqual(posicao(curta.patrulheiro), { x: 130, y: 196 });
  assert.equal(curta.patrulheiro.parado, true);

  const longa = comPatrulheiro(ROTA_RETA);
  longa.ate(311 / 60);
  assert.ok(longa.patrulheiro.x < 516);
  longa.ate(312 / 60);
  assert.deepEqual(posicao(longa.patrulheiro), { x: 516, y: 196 });
});

test('fica parado 0,5 s no ponto e só então segue para o próximo', () => {
  const { patrulheiro, ate } = comPatrulheiro([{ x: 100, y: 196 }, { x: 180, y: 196 }]);
  ate(1);
  assert.equal(patrulheiro.x, 180);
  ate(1.25);
  assert.equal(patrulheiro.x, 180);
  assert.equal(patrulheiro.parado, true);
  ate(1.5);
  assert.equal(patrulheiro.x, 180);
  ate(1.5 + QUADRO);
  assert.ok(perto(patrulheiro.x, 180 - 80 / 60));
  assert.equal(patrulheiro.parado, false);
});

test('a pausa conta o tempo do jogo, também com atualizações longas', () => {
  const { mundo, patrulheiro } = comPatrulheiro([{ x: 100, y: 196 }, { x: 180, y: 196 }]);
  const teclado = criarTeclado();
  mundo.atualizar(1, teclado);
  mundo.atualizar(0.3, teclado);
  assert.equal(patrulheiro.x, 180);
  mundo.atualizar(0.3, teclado);
  assert.ok(perto(patrulheiro.x, 180 - 80 * 0.1));
});

test('depois do último ponto volta para rota[0] e repete o caminho', () => {
  const { patrulheiro, ate } = comPatrulheiro(ROTA_QUADRADA);
  // Trechos de 1,6 s, 2,8 s, 1,6 s e 2,8 s, com 0,5 s parado em cada ponto.
  const roteiro = [
    [1.85, { x: 324, y: 420 }],
    [5.15, { x: 548, y: 420 }],
    [7.25, { x: 548, y: 292 }],
    [10.55, { x: 324, y: 292 }],
    [11.6, { x: 324, y: 356 }],
  ];
  for (const [instante, esperado] of roteiro) {
    ate(instante);
    assert.ok(perto(patrulheiro.x, esperado.x) && perto(patrulheiro.y, esperado.y), `em ${instante} s: ${patrulheiro.x}, ${patrulheiro.y}`);
  }
});

test('não testa paredes: atravessa a parede que estiver na rota', () => {
  const { patrulheiro, ate } = comPatrulheiro([{ x: 100, y: 100 }, { x: 300, y: 100 }]);
  ate(2.75);
  assert.deepEqual(posicao(patrulheiro), { x: 300, y: 100 });
});

test('ao tocar o jogador, chama receberDano(mundo, 1, patrulheiro)', () => {
  const mundo = criarMundo();
  const { jogador } = mundo;
  const patrulheiro = mundo.adicionarEntidade(criarPatrulheiro([{ x: jogador.x + 10, y: jogador.y }, { x: jogador.x + 10, y: 300 }]));
  const chamadas = [];
  const receberDano = jogador.receberDano;
  jogador.receberDano = (...args) => {
    chamadas.push(args);
    return receberDano(...args);
  };
  mundo.atualizar(QUADRO, criarTeclado());
  assert.equal(chamadas.length, 1);
  const [mundoRecebido, quantidade, origem] = chamadas[0];
  assert.equal(mundoRecebido, mundo);
  assert.equal(quantidade, 1);
  assert.equal(origem, patrulheiro);
  assert.equal(jogador.vida, 2);
});

test('encostado o tempo todo, a base decide quando tirar vida de novo', () => {
  const mundo = criarMundo();
  const { jogador } = mundo;
  mundo.adicionarEntidade(criarPatrulheiro([{ x: jogador.x, y: jogador.y }, { x: jogador.x + 4, y: jogador.y }]));
  const ate = criarRelogio(mundo);
  ate(0.9);
  assert.equal(jogador.vida, 2);
  ate(1.1);
  assert.equal(jogador.vida, 1);
});

test('caixas que só se encostam pela borda não tiram vida', () => {
  const mundo = criarMundo();
  const { jogador } = mundo;
  const x = jogador.x - 24;
  mundo.adicionarEntidade(criarPatrulheiro([{ x, y: jogador.y }, { x, y: jogador.y + 100 }]));
  criarRelogio(mundo)(0.5);
  assert.equal(jogador.vida, 3);
});

test('funciona sozinho, sem instalar, numa sala qualquer', () => {
  const mundo = criarMundo({ mapa: ['########', '#J.....#', '#......#', '########'] });
  const { jogador } = mundo;
  mundo.adicionarEntidade(criarPatrulheiro([{ x: 160, y: jogador.y }, { x: 0, y: jogador.y }]));
  const ate = criarRelogio(mundo);
  ate(1);
  assert.equal(jogador.vida, 3);
  ate(1.3);
  assert.equal(jogador.vida, 2);
});

test('instalar coloca os dois patrulheiros a cada partida nova, nas rotas da especificação', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const patrulheiros = () => jogo.mundo.entidades.filter((e) => e.etiqueta === 'patrulheiro');
  assert.equal(jogo.mundo.contarEntidades('patrulheiro'), 2);
  assert.deepEqual(patrulheiros().map(posicao), [{ x: 100, y: 196 }, { x: 324, y: 292 }]);

  for (let i = 0; i < 327; i += 1) jogo.atualizar(QUADRO);
  const [reta, quadrada] = patrulheiros();
  assert.deepEqual(posicao(reta), { x: 516, y: 196 });
  assert.ok(perto(quadrada.x, 548) && perto(quadrada.y, 416), `${quadrada.x}, ${quadrada.y}`);
  assert.equal(jogo.mundo.jogador.vida, 3);

  const anterior = jogo.mundo;
  jogo.novaPartida();
  assert.notEqual(jogo.mundo, anterior);
  assert.equal(jogo.mundo.contarEntidades('patrulheiro'), 2);
  assert.deepEqual(patrulheiros().map(posicao), [{ x: 100, y: 196 }, { x: 324, y: 292 }]);
});

test('carregado como no navegador (?modulo=patrulheiro), roda junto com os módulos da lista', async () => {
  const jogo = criarJogo();
  const caminhos = modulosParaCarregar(new URLSearchParams('?modulo=patrulheiro'), MODULOS);
  assert.ok(caminhos.includes('./modulos/patrulheiro.js'));
  for (const caminho of caminhos) jogo.instalar(await import(new URL(`../${caminho.slice(2)}`, import.meta.url)));
  jogo.novaPartida();
  assert.equal(jogo.mundo.contarEntidades('patrulheiro'), 2);
  const tela = criarCtxFalso();
  for (let i = 0; i < 600; i += 1) {
    jogo.atualizar(QUADRO);
    jogo.desenhar(tela);
  }
});

test('C2: dá para ver se ele está andando ou parado e para onde vai', () => {
  const { patrulheiro, ate } = comPatrulheiro([{ x: 100, y: 196 }, { x: 180, y: 196 }]);
  // A seta é o que aparece do lado de fora do corpo e não é o rastro.
  const temSeta = (cores) => [...cores].some((c) => c !== null && c !== CORES.apagado);
  const ver = () => {
    const x = Math.round(patrulheiro.x);
    const y = Math.round(patrulheiro.y);
    const { cores, todas } = rasterizar((ctx) => patrulheiro.desenhar(ctx));
    return {
      rastro: todas.has(CORES.apagado),
      aDireita: cores(x + 24, y, x + 35, y + 23),
      aEsquerda: cores(x - 12, y, x - 1, y + 23),
      pupilaNaDireita: cores(x + 7, y + 8, x + 9, y + 14).has(CORES.fundo) && !cores(x + 3, y + 8, x + 5, y + 14).has(CORES.fundo),
      pupilaNaEsquerda: cores(x + 3, y + 8, x + 5, y + 14).has(CORES.fundo) && !cores(x + 7, y + 8, x + 9, y + 14).has(CORES.fundo),
    };
  };

  ate(0.5);
  const indo = ver();
  assert.ok(indo.rastro && indo.aEsquerda.has(CORES.apagado), 'rastro atrás de quem anda');
  assert.ok(temSeta(indo.aDireita) && !temSeta(indo.aEsquerda), 'seta do lado para onde vai');
  assert.ok(indo.pupilaNaDireita, 'olha para onde vai');

  ate(1.25);
  const parado = ver();
  assert.equal(patrulheiro.parado, true);
  assert.equal(parado.rastro, false, 'parado não tem rastro');
  assert.ok(temSeta(parado.aEsquerda) && !temSeta(parado.aDireita), 'a seta já aponta o próximo ponto');
  assert.ok(parado.pupilaNaEsquerda, 'olha para o próximo ponto');

  ate(1.75);
  const voltando = ver();
  assert.ok(voltando.rastro && voltando.aDireita.has(CORES.apagado));
  assert.ok(temSeta(voltando.aEsquerda) && !temSeta(voltando.aDireita));
});

test('C4: quadrado #e0503c de 24 px com rosto bravo, com contraste de pelo menos 3:1', () => {
  const patrulheiro = criarPatrulheiro(ROTA_RETA);
  const { ctx, cor, todas } = rasterizar((c) => patrulheiro.desenhar(c));
  assert.deepEqual(ctx.chamadas.find((c) => c.metodo === 'fillRect').args, [100, 196, 24, 24], 'o corpo vem primeiro');
  const corpo = [];
  for (let i = 0; i < 24; i += 1) for (let j = 0; j < 24; j += 1) corpo.push(cor(100 + i, 196 + j));
  assert.ok(corpo.every((c) => c !== null), 'quadrado cheio');
  for (const [i, j] of [[0, 0], [23, 0], [0, 23], [23, 23]]) assert.equal(cor(100 + i, 196 + j), VERMELHO);
  const detalhes = new Set(corpo.filter((c) => c !== VERMELHO));
  assert.ok(detalhes.has(CORES.texto) && detalhes.has(CORES.fundo), 'olhos claros e traços escuros no rosto');
  for (const c of detalhes) assert.ok(contraste(c, VERMELHO) >= 3, `detalhe ${c}`);
  assert.ok(contraste(VERMELHO, CORES.fundo) >= 3);
  for (const c of todas) if (!detalhes.has(c)) assert.ok(contraste(c, CORES.fundo) >= 3, `fora do corpo: ${c}`);
});

test('C5: encostar mostra "-1" e faíscas no ponto do toque, e depois some', () => {
  const mundo = criarMundo();
  const { jogador } = mundo;
  mundo.adicionarEntidade(criarPatrulheiro([{ x: 46, y: 36 }, { x: 46, y: 300 }]));
  const ate = criarRelogio(mundo);
  ate(QUADRO);
  assert.equal(jogador.vida, 2);

  // Patrulheiro em (46, 37,3) e jogador em (36, 36): o toque é o meio da parte em comum.
  const toque = { x: (46 + 60) / 2, y: (36 + 80 / 60 + 60) / 2 };
  const painel = desenharPainel(mundo);
  const numero = painel.textos.find((t) => t.texto === '-1');
  assert.ok(numero, 'mostra o -1');
  assert.ok(Math.abs(numero.x - toque.x) <= 1 && numero.y < jogador.y, 'logo acima do ponto do toque');
  assert.ok(contraste(numero.cor, painel.cor(numero.x, numero.y + 7)) >= 4.5, 'texto legível');
  assert.ok(painel.cores(toque.x - 30, toque.y - 30, toque.x + 30, toque.y + 30).has(CORES.texto), 'faíscas perto do toque');

  ate(1.2);
  assert.equal(jogador.vida, 2);
  const tela = criarCtxFalso();
  desenharMundo(tela, mundo);
  assert.ok(!textosDesenhados(tela).includes('-1'));
});

test('C5: dano evitado por um filtro mostra as faíscas, sem o "-1"', () => {
  const mundo = criarMundo();
  mundo.filtrosDeDano.push(() => 0);
  mundo.adicionarEntidade(criarPatrulheiro([{ x: 46, y: 36 }, { x: 46, y: 300 }]));
  criarRelogio(mundo)(QUADRO);
  assert.equal(mundo.jogador.vida, 3);
  const painel = desenharPainel(mundo);
  assert.ok(painel.todas.has(CORES.texto));
  assert.ok(!painel.textos.some((t) => t.texto === '-1'));
});

test('C6: na primeira vez que um patrulheiro aparece na partida, um aviso curto diz que ele tira vida', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const avisosDoPatrulheiro = () => jogo.mundo.avisos.filter((a) => a.texto.includes('patrulheiro'));
  assert.equal(avisosDoPatrulheiro().length, 1);
  const [aviso] = avisosDoPatrulheiro();
  assert.match(aviso.texto, /tira vida/);
  assert.ok(aviso.texto.length <= 48, 'texto curto');
  assert.ok(contraste(CORES.destaque, CORES.fundo) >= 4.5, 'a base desenha os avisos com contraste suficiente');

  jogo.atualizar(QUADRO);
  assert.equal(avisosDoPatrulheiro().length, 1, 'dois patrulheiros, um aviso só');
  const tela = criarCtxFalso();
  jogo.desenhar(tela);
  assert.ok(textosDesenhados(tela).includes(aviso.texto));

  jogo.novaPartida();
  assert.equal(avisosDoPatrulheiro().length, 1, 'partida nova avisa de novo');
});

test('C6: posto num mundo sem instalar, o patrulheiro também avisa uma vez só', () => {
  const mundo = criarMundo();
  mundo.adicionarEntidade(criarPatrulheiro(ROTA_RETA));
  mundo.adicionarEntidade(criarPatrulheiro(ROTA_QUADRADA));
  const ate = criarRelogio(mundo);
  ate(QUADRO);
  assert.equal(mundo.avisos.length, 1);
  assert.match(mundo.avisos[0].texto, /tira vida/);
  ate(10);
  assert.equal(mundo.avisos.length, 0);
});
