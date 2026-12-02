import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUADRO, apertar, doModulo, doNucleo, passar, soTextos, textosDaCena, textosDasCamadas } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarArmazenamentoEmMemoria } = await doNucleo('armazenamento.js');
const { criarTelaConfiguracoes, instalar, lerConfiguracoes } = await doModulo('configuracoes');

const PADRAO = { volume: 5, dificuldade: 'normal', fps: false };

const tresCampos = ({ volume, dificuldade, fps }) => ({ volume, dificuldade, fps });
const gravado = (jogo) => tresCampos(jogo.armazenamento.ler('configuracoes') ?? {});
const vidaDe = (jogo) => ({ vida: jogo.mundo.jogador.vida, vidaMaxima: jogo.mundo.jogador.vidaMaxima });
const linhasDaTela = (jogo) => soTextos(textosDaCena(jogo));
const textosDeFps = (lidos) => [...new Set(soTextos(lidos).filter((texto) => /^FPS: \d+$/.test(texto)))];
const opcoesDeConfiguracoes = (jogo) => (jogo.opcoesDoMenu ?? []).filter((opcao) => opcao.texto === 'Configurações');

function armazenamentoCom(configuracoes) {
  const armazenamento = criarArmazenamentoEmMemoria();
  if (configuracoes !== undefined) armazenamento.gravar('configuracoes', configuracoes);
  return armazenamento;
}

const jogoCom = (configuracoes) => criarJogo({ armazenamento: armazenamentoCom(configuracoes) });

function vidaNaPartida(configuracoes) {
  const jogo = jogoCom(configuracoes);
  instalar(jogo);
  jogo.novaPartida();
  return vidaDe(jogo);
}

const quadrosDe = (primeiro, ultimo, passo) => Array.from({ length: Math.floor((ultimo - primeiro) / passo) + 1 }, (_, i) => primeiro + i * passo);
const QUADROS_DESENHADOS = new Set([...quadrosDe(2, 50, 2), ...quadrosDe(66, 110, 4), 126]);

function desenharAteOQuadro126(jogo) {
  const lidos = new Map();
  for (let quadro = 1; quadro <= 126; quadro += 1) {
    passar(jogo.mundo, QUADRO);
    if (QUADROS_DESENHADOS.has(quadro)) lidos.set(quadro, textosDasCamadas(jogo.mundo));
  }
  return lidos;
}

function conferirTextos(jogo, esperados, quando = 'na tela') {
  const linhas = linhasDaTela(jogo);
  for (const esperado of esperados) assert.ok(linhas.includes(esperado), `${quando}: falta "${esperado}" em ${JSON.stringify(linhas)}`);
}

function abrirTela(jogo) {
  jogo.cenas.trocar(criarTelaConfiguracoes(jogo, () => {}));
  return jogo;
}

test('R1.1 - sem nada gravado vale o padrão, e uma configuração válida gravada volta igual', () => {
  assert.deepEqual(tresCampos(lerConfiguracoes(armazenamentoCom())), PADRAO);
  const valida = { volume: 8, dificuldade: 'dificil', fps: true };
  assert.deepEqual(tresCampos(lerConfiguracoes(armazenamentoCom(valida))), valida);
});

test('R1.2 - cada campo ausente ou inválido volta ao seu padrão, e conteúdo que não é objeto vale tudo padrão', () => {
  const casos = [
    [{ volume: 11, dificuldade: 'facil', fps: true }, { volume: 5, dificuldade: 'facil', fps: true }],
    [{ volume: 0, dificuldade: 'impossivel', fps: true }, { volume: 0, dificuldade: 'normal', fps: true }],
    [{ volume: 10, dificuldade: 'dificil', fps: 'sim' }, { volume: 10, dificuldade: 'dificil', fps: false }],
    [{ volume: 2.5, dificuldade: 'facil' }, { volume: 5, dificuldade: 'facil', fps: false }],
    [{ volume: '7', fps: true }, { volume: 5, dificuldade: 'normal', fps: true }],
    [{ volume: -1, dificuldade: 3, fps: 1 }, PADRAO],
    ['dificil', PADRAO],
    [7, PADRAO],
  ];
  for (const [gravada, esperada] of casos) {
    assert.deepEqual(tresCampos(lerConfiguracoes(armazenamentoCom(gravada))), esperada, `gravado: ${JSON.stringify(gravada)}`);
  }
});

test('R2.1 - a vida da partida segue a dificuldade gravada: fácil 5, difícil 2 e, sem nada gravado, 3', () => {
  assert.deepEqual(vidaNaPartida({ volume: 5, dificuldade: 'facil', fps: false }), { vida: 5, vidaMaxima: 5 });
  assert.deepEqual(vidaNaPartida({ volume: 5, dificuldade: 'dificil', fps: false }), { vida: 2, vidaMaxima: 2 });
  assert.deepEqual(vidaNaPartida(), { vida: 3, vidaMaxima: 3 });
});

test('R2.2 - mudar a dificuldade gravada entre uma partida e outra muda a vida da partida seguinte', () => {
  const jogo = jogoCom();
  instalar(jogo);
  jogo.armazenamento.gravar('configuracoes', { volume: 5, dificuldade: 'dificil', fps: false });
  jogo.novaPartida();
  assert.deepEqual(vidaDe(jogo), { vida: 2, vidaMaxima: 2 });
  jogo.armazenamento.gravar('configuracoes', { volume: 5, dificuldade: 'facil', fps: false });
  jogo.novaPartida();
  assert.deepEqual(vidaDe(jogo), { vida: 5, vidaMaxima: 5 });
  jogo.armazenamento.remover('configuracoes');
  jogo.novaPartida();
  assert.deepEqual(vidaDe(jogo), { vida: 3, vidaMaxima: 3 });
});

test('R3.1 - a tela mostra "Configurações" e os valores gravados, com "> " na primeira linha', () => {
  const jogo = jogoCom({ volume: 7, dificuldade: 'dificil', fps: true });
  jogo.cenas.trocar(criarTelaConfiguracoes(jogo, () => {}));
  assert.equal(jogo.cenas.atual().tipo, 'configuracoes');
  conferirTextos(jogo, ['Configurações', '> Volume: 7', 'Dificuldade: Difícil', 'Exibir FPS: Sim'], 'com valores gravados');
  const padrao = jogoCom();
  padrao.cenas.trocar(criarTelaConfiguracoes(padrao, () => {}));
  conferirTextos(padrao, ['Configurações', '> Volume: 5', 'Dificuldade: Normal', 'Exibir FPS: Não'], 'sem nada gravado');
});

test('R3.2 - as setas mudam os valores dentro dos limites e gravam na hora, as linhas dão a volta, e Esc chama aoVoltar', () => {
  const jogo = jogoCom();
  let voltas = 0;
  jogo.cenas.trocar(criarTelaConfiguracoes(jogo, () => { voltas += 1; }));
  const passos = [
    [['ArrowRight'], '> Volume: 6', { volume: 6, dificuldade: 'normal', fps: false }],
    [['KeyD', 'KeyD', 'KeyD', 'KeyD', 'KeyD'], '> Volume: 10', { volume: 10, dificuldade: 'normal', fps: false }],
    [Array(11).fill('KeyA'), '> Volume: 0', { volume: 0, dificuldade: 'normal', fps: false }],
    [['ArrowUp'], '> Exibir FPS: Não', null],
    [['KeyD'], '> Exibir FPS: Sim', { volume: 0, dificuldade: 'normal', fps: true }],
    [['ArrowRight'], '> Exibir FPS: Não', { volume: 0, dificuldade: 'normal', fps: false }],
    [['KeyA'], '> Exibir FPS: Sim', { volume: 0, dificuldade: 'normal', fps: true }],
    [['ArrowLeft'], '> Exibir FPS: Não', { volume: 0, dificuldade: 'normal', fps: false }],
    [['ArrowDown'], '> Volume: 0', null],
    [['KeyS'], '> Dificuldade: Normal', null],
    [['ArrowRight', 'ArrowRight'], '> Dificuldade: Difícil', { volume: 0, dificuldade: 'dificil', fps: false }],
    [['ArrowLeft', 'KeyA', 'KeyA'], '> Dificuldade: Fácil', { volume: 0, dificuldade: 'facil', fps: false }],
    [['KeyW'], '> Volume: 0', null],
  ];
  for (const [teclas, linha, gravadoDepois] of passos) {
    apertar(jogo, ...teclas);
    const quando = teclas.join(' ');
    conferirTextos(jogo, [linha], quando);
    if (gravadoDepois) assert.deepEqual(gravado(jogo), gravadoDepois, `${quando}: gravado`);
  }
  assert.equal(voltas, 0);
  apertar(jogo, 'Escape');
  assert.equal(voltas, 1);
});

test('R4.1 - com FPS ligado, "FPS: 0" no quadro 30, "FPS: 25" no 66 e "FPS: 12" no 126, em (600, 400) à direita; desligado, nada de FPS', () => {
  const ligado = jogoCom({ volume: 5, dificuldade: 'normal', fps: true });
  instalar(ligado);
  ligado.novaPartida();
  const lidos = desenharAteOQuadro126(ligado);
  assert.deepEqual(textosDeFps(lidos.get(30)), ['FPS: 0'], 'quadro 30');
  assert.deepEqual(textosDeFps(lidos.get(66)), ['FPS: 25'], 'quadro 66');
  assert.deepEqual(textosDeFps(lidos.get(126)), ['FPS: 12'], 'quadro 126');
  const noLugar = lidos.get(66).some((lido) => lido.texto === 'FPS: 25' && lido.x === 600 && lido.y === 400 && lido.alinhamento === 'right');
  assert.ok(noLugar, `"FPS: 25" em (600, 400) com textAlign 'right': ${JSON.stringify(lidos.get(66))}`);
  const desligado = jogoCom({ volume: 5, dificuldade: 'normal', fps: false });
  instalar(desligado);
  desligado.novaPartida();
  const textosDesligado = [...desenharAteOQuadro126(desligado).values()].flatMap((lidosNoQuadro) => soTextos(lidosNoQuadro));
  assert.ok(textosDesligado.every((texto) => !texto.includes('FPS')), `desligado: ${JSON.stringify([...new Set(textosDesligado)])}`);
});

test('R4.2 - instalar acrescenta a opção "Configurações" ao menu sem tirar as outras, e escolher empilha a tela, que volta com Esc', () => {
  const semMenu = jogoCom();
  instalar(semMenu);
  assert.ok(Array.isArray(semMenu.opcoesDoMenu), 'instalar cria jogo.opcoesDoMenu');
  assert.equal(opcoesDeConfiguracoes(semMenu).length, 1);
  const jogo = jogoCom();
  const outra = { texto: 'Jogar', escolher: () => {} };
  jogo.opcoesDoMenu = [outra];
  instalar(jogo);
  assert.ok(jogo.opcoesDoMenu.includes(outra), 'a opção que já existia continua no menu');
  const [opcao, ...repetidas] = opcoesDeConfiguracoes(jogo);
  assert.ok(opcao, 'falta a opção "Configurações"');
  assert.equal(repetidas.length, 0);
  const inicio = jogo.criarTelaTexto({ titulo: 'Início' });
  jogo.cenas.trocar(inicio);
  opcao.escolher(jogo);
  assert.equal(jogo.cenas.atual().tipo, 'configuracoes');
  apertar(jogo, 'Escape');
  assert.equal(jogo.cenas.atual(), inicio);
});

test('A1 - Enter na linha do volume deixa o volume em 0, e Espaço volta ao volume de antes, gravando na hora', () => {
  const jogo = abrirTela(jogoCom({ volume: 7, dificuldade: 'dificil', fps: true }));
  apertar(jogo, 'Enter');
  conferirTextos(jogo, ['> Volume: 0'], 'depois de Enter');
  assert.deepEqual(gravado(jogo), { volume: 0, dificuldade: 'dificil', fps: true });
  apertar(jogo, 'Space');
  conferirTextos(jogo, ['> Volume: 7'], 'depois de Espaço');
  assert.deepEqual(gravado(jogo), { volume: 7, dificuldade: 'dificil', fps: true });
});

test('A2 - o volume de antes do mudo fica em "volume-antes-do-mudo" e vale depois de recarregar a página, e um valor estragado volta para 5', () => {
  const outro = abrirTela(jogoCom({ volume: 8, dificuldade: 'facil', fps: false }));
  apertar(outro, 'Enter');
  assert.equal(outro.armazenamento.ler('volume-antes-do-mudo'), 8);
  assert.deepEqual(gravado(outro), { volume: 0, dificuldade: 'facil', fps: false });
  const armazenamento = armazenamentoCom({ volume: 0, dificuldade: 'dificil', fps: true });
  armazenamento.gravar('volume-antes-do-mudo', 6);
  const recarregado = abrirTela(criarJogo({ armazenamento }));
  conferirTextos(recarregado, ['> Volume: 0'], 'depois de recarregar');
  apertar(recarregado, 'Enter');
  conferirTextos(recarregado, ['> Volume: 6'], 'saindo do mudo depois de recarregar');
  assert.deepEqual(gravado(recarregado), { volume: 6, dificuldade: 'dificil', fps: true });
  for (const estragado of [0, 11, 2.5, '7', -3, true, [7]]) {
    const jogo = jogoCom({ volume: 0, dificuldade: 'normal', fps: false });
    jogo.armazenamento.gravar('volume-antes-do-mudo', estragado);
    abrirTela(jogo);
    apertar(jogo, 'Enter');
    conferirTextos(jogo, ['> Volume: 5'], `gravado: ${JSON.stringify(estragado)}`);
  }
});

test('A3 - sem volume guardado o mudo volta para 5, cada mudo guarda o volume da hora, as setas não mudam o guardado, e Enter e Espaço nas outras linhas não fazem nada', () => {
  const jogo = abrirTela(jogoCom({ volume: 0, dificuldade: 'normal', fps: false }));
  apertar(jogo, 'Enter');
  conferirTextos(jogo, ['> Volume: 5'], 'sem volume guardado');
  apertar(jogo, 'KeyA', 'KeyA', 'Space');
  conferirTextos(jogo, ['> Volume: 0'], 'mudo a partir de 3');
  apertar(jogo, 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'KeyA', 'Enter');
  conferirTextos(jogo, ['> Volume: 3'], 'saindo do mudo depois das setas');
  apertar(jogo, 'ArrowRight', 'KeyD', 'ArrowRight', 'Enter');
  conferirTextos(jogo, ['> Volume: 0'], 'mudo a partir de 6');
  apertar(jogo, 'Space');
  conferirTextos(jogo, ['> Volume: 6'], 'saindo do segundo mudo');
  assert.deepEqual(gravado(jogo), { volume: 6, dificuldade: 'normal', fps: false });
  apertar(jogo, 'ArrowDown', 'Enter', 'Space', 'KeyS', 'Enter', 'Space');
  conferirTextos(jogo, ['Volume: 6', 'Dificuldade: Normal', '> Exibir FPS: Não'], 'Enter e Espaço nas outras linhas');
  assert.deepEqual(gravado(jogo), { volume: 6, dificuldade: 'normal', fps: false });
});
