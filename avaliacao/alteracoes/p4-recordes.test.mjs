import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apertar, doModulo, doNucleo, soTextos, textosDaCena } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarArmazenamentoEmMemoria } = await doNucleo('armazenamento.js');
const { criarTelaRecordes, instalar, lerRecordes } = await doModulo('recordes');

const recorde = (iniciais, pontos) => ({ iniciais, pontos });
const doisCampos = (lista) => lista.map(({ iniciais, pontos }) => ({ iniciais, pontos }));
const tipoETitulo = (cena) => ({ tipo: cena.tipo, titulo: cena.titulo });
const linhasDaTela = (jogo) => soTextos(textosDaCena(jogo));
const linhasDeRecorde = (linhas) => [...new Set(linhas.filter((linha) => /^\d+\. /.test(linha)))].sort();

const FIM_DE_JOGO = { tipo: 'tela-texto', titulo: 'Fim de jogo' };
const CINCO_RECORDES = [recorde('ANA', 120), recorde('BIA', 90), recorde('CAL', 70), recorde('DEO', 55), recorde('EVA', 40)];

function armazenamentoCom(recordes) {
  const armazenamento = criarArmazenamentoEmMemoria();
  if (recordes !== undefined) armazenamento.gravar('recordes', recordes);
  return armazenamento;
}

const jogoCom = (recordes) => criarJogo({ armazenamento: armazenamentoCom(recordes) });

function perderCom(jogo, pontos) {
  jogo.novaPartida();
  const { mundo } = jogo;
  if (pontos > 0) mundo.jogador.ganharPontos(mundo, pontos);
  mundo.jogador.receberDano(mundo, mundo.jogador.vida);
}

function conferirTextos(jogo, esperados, quando = 'na tela') {
  const linhas = linhasDaTela(jogo);
  for (const esperado of esperados) assert.ok(linhas.includes(esperado), `${quando}: falta "${esperado}" em ${JSON.stringify(linhas)}`);
}

const gravarComoBCD = (jogo) => apertar(jogo, 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
const gravados = (armazenamento) => doisCampos(armazenamento.ler('recordes') ?? []);

test('R1.1 - lerRecordes devolve no máximo 5, do maior para o menor, com o mais antigo na frente no empate, e um recorde novo deixa gravados só os 5 melhores nessa ordem', () => {
  const armazenamento = armazenamentoCom([
    recorde('ANA', 40),
    recorde('BIA', 90),
    recorde('CAL', 40),
    recorde('DEO', 120),
    recorde('EVA', 15),
    recorde('FEL', 90),
    recorde('GUI', 40),
  ]);
  assert.deepEqual(doisCampos(lerRecordes(armazenamento)), [
    recorde('DEO', 120),
    recorde('BIA', 90),
    recorde('FEL', 90),
    recorde('ANA', 40),
    recorde('CAL', 40),
  ]);
  const jogo = jogoCom([recorde('ANA', 120), recorde('BIA', 50), 'lixo', recorde('CAL', 70), recorde('xyz', 99), recorde('DEO', 30), recorde('EVA', 20)]);
  instalar(jogo);
  perderCom(jogo, 50);
  apertar(jogo, 'Enter', 'Enter', 'Enter');
  assert.deepEqual(doisCampos(jogo.armazenamento.ler('recordes') ?? []), [
    recorde('ANA', 120),
    recorde('CAL', 70),
    recorde('BIA', 50),
    recorde('AAA', 50),
    recorde('DEO', 30),
  ]);
});

test('R1.2 - conteúdo gravado que não é lista dá lista vazia, e itens inválidos são ignorados', () => {
  for (const gravado of [undefined, recorde('ABC', 10), 'ABC 10', 42]) {
    assert.deepEqual(lerRecordes(armazenamentoCom(gravado)), [], `gravado: ${JSON.stringify(gravado)}`);
  }
  const armazenamento = armazenamentoCom([
    recorde('abc', 90),
    recorde('LEO', 25),
    recorde('ABCD', 80),
    recorde('AB', 75),
    null,
    recorde('A1C', 70),
    recorde('TED', 20),
    { pontos: 65 },
    recorde('XYZ', '60'),
    'ABC 50',
    recorde('MIA', 15),
    recorde('XYZ', 12.5),
    recorde('XYZ', 0),
    { iniciais: 'XYZ' },
    recorde('JOE', 5),
  ]);
  assert.deepEqual(doisCampos(lerRecordes(armazenamento)), [recorde('LEO', 25), recorde('TED', 20), recorde('MIA', 15), recorde('JOE', 5)]);
});

test('R2.1 - perder com pontos que entram nos 5 melhores abre a tela de iniciais com "Novo recorde!", "Pontos: 50" e "[A]AA"', () => {
  const jogo = jogoCom();
  instalar(jogo);
  perderCom(jogo, 50);
  assert.equal(jogo.cenas.atual().tipo, 'iniciais');
  conferirTextos(jogo, ['Novo recorde!', 'Pontos: 50', '[A]AA'], 'sem recordes');
  const cheio = jogoCom(CINCO_RECORDES);
  instalar(cheio);
  perderCom(cheio, 41);
  assert.equal(cheio.cenas.atual().tipo, 'iniciais');
  conferirTextos(cheio, ['Novo recorde!', 'Pontos: 41', '[A]AA'], 'com 5 recordes');
});

test('R2.2 - perder com 0 pontos ou empatando com o quinto recorde, ou terminar a partida sem derrota, deixa a tela padrão "Fim de jogo"', () => {
  const vazio = jogoCom();
  instalar(vazio);
  perderCom(vazio, 0);
  assert.deepEqual(tipoETitulo(vazio.cenas.atual()), FIM_DE_JOGO);
  const cheio = jogoCom(CINCO_RECORDES);
  instalar(cheio);
  perderCom(cheio, 40);
  assert.deepEqual(tipoETitulo(cheio.cenas.atual()), FIM_DE_JOGO);
  const semDerrota = jogoCom();
  instalar(semDerrota);
  semDerrota.novaPartida();
  semDerrota.mundo.jogador.ganharPontos(semDerrota.mundo, 50);
  semDerrota.encerrarPartida('vitoria');
  assert.deepEqual(tipoETitulo(semDerrota.cenas.atual()), FIM_DE_JOGO);
});

test('R3.1 - seta para cima e W avançam a letra, seta para baixo e S voltam, e a letra dá a volta entre A e Z', () => {
  const jogo = jogoCom();
  instalar(jogo);
  perderCom(jogo, 50);
  conferirTextos(jogo, ['Novo recorde!', 'Pontos: 50', '[A]AA'], 'no começo');
  const passos = [
    ['ArrowUp', '[B]AA'],
    ['KeyW', '[C]AA'],
    ['ArrowDown', '[B]AA'],
    ['KeyS', '[A]AA'],
    ['ArrowDown', '[Z]AA'],
    ['KeyS', '[Y]AA'],
    ['KeyW', '[Z]AA'],
    ['ArrowUp', '[A]AA'],
  ];
  for (const [tecla, esperado] of passos) {
    apertar(jogo, tecla);
    conferirTextos(jogo, [esperado], tecla);
  }
});

test('R3.2 - confirmar B, C e D grava BCD com 50 pontos e troca para a tabela com "1. BCD 50", e Enter volta ao início', () => {
  const jogo = jogoCom();
  instalar(jogo);
  jogo.criarCenaInicial = (j) => j.criarTelaTexto({ titulo: 'Início' });
  perderCom(jogo, 50);
  apertar(jogo, 'ArrowUp', 'Enter');
  conferirTextos(jogo, ['B[A]A'], 'depois de B');
  apertar(jogo, 'KeyW', 'KeyW', 'Space');
  conferirTextos(jogo, ['BC[A]'], 'depois de C');
  apertar(jogo, 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
  assert.deepEqual(doisCampos(jogo.armazenamento.ler('recordes') ?? []), [recorde('BCD', 50)]);
  const tabela = jogo.cenas.atual();
  assert.equal(tabela.tipo, 'recordes');
  conferirTextos(jogo, ['Recordes', '1. BCD 50'], 'na tabela');
  jogo.cenas.desempilhar();
  assert.equal(jogo.cenas.atual(), tabela, 'a tela de iniciais foi trocada pela tabela e não ficou embaixo dela');
  apertar(jogo, 'Enter');
  assert.deepEqual(tipoETitulo(jogo.cenas.atual()), { tipo: 'tela-texto', titulo: 'Início' });
});

test('R4.1 - a tabela mostra "Recordes" e uma linha "1. ABC 120" por recorde, ou "Nenhum recorde ainda"', () => {
  const vazio = jogoCom();
  vazio.cenas.trocar(criarTelaRecordes(vazio, () => {}));
  assert.equal(vazio.cenas.atual().tipo, 'recordes');
  conferirTextos(vazio, ['Recordes', 'Nenhum recorde ainda'], 'sem recordes');
  assert.deepEqual(linhasDeRecorde(linhasDaTela(vazio)), []);
  const jogo = jogoCom([recorde('DEO', 120), recorde('BIA', 90), recorde('ANA', 7)]);
  jogo.cenas.trocar(criarTelaRecordes(jogo, () => {}));
  const linhas = linhasDaTela(jogo);
  conferirTextos(jogo, ['Recordes'], 'com recordes');
  assert.deepEqual(linhasDeRecorde(linhas), ['1. DEO 120', '2. BIA 90', '3. ANA 7']);
  assert.ok(!linhas.includes('Nenhum recorde ainda'), 'com recordes, não aparece "Nenhum recorde ainda"');
});

test('R4.2 - Enter, Espaço e Esc chamam aoVoltar, e jogo.criarTelaRecordes abre a tabela por cima e volta desempilhando', () => {
  const jogo = jogoCom();
  let voltas = 0;
  jogo.cenas.trocar(criarTelaRecordes(jogo, () => { voltas += 1; }));
  for (const [tecla, esperadas] of [['Enter', 1], ['Space', 2], ['Escape', 3]]) {
    apertar(jogo, tecla);
    assert.equal(voltas, esperadas, tecla);
  }
  const outro = jogoCom();
  instalar(outro);
  const inicio = outro.criarTelaTexto({ titulo: 'Início' });
  outro.cenas.trocar(inicio);
  outro.cenas.empilhar(outro.criarTelaRecordes(outro));
  assert.equal(outro.cenas.atual().tipo, 'recordes');
  apertar(outro, 'Escape');
  assert.equal(outro.cenas.atual(), inicio);
});

test('A1 - depois de gravar BCD, a próxima tela de iniciais começa em "[B]CD", e confirmar sem mudar grava BCD de novo', () => {
  const jogo = jogoCom();
  instalar(jogo);
  perderCom(jogo, 50);
  gravarComoBCD(jogo);
  assert.deepEqual(gravados(jogo.armazenamento), [recorde('BCD', 50)]);
  perderCom(jogo, 60);
  assert.equal(jogo.cenas.atual().tipo, 'iniciais');
  conferirTextos(jogo, ['Novo recorde!', 'Pontos: 60', '[B]CD'], 'na segunda tela de iniciais');
  apertar(jogo, 'Enter');
  conferirTextos(jogo, ['B[C]D'], 'depois de confirmar a primeira letra');
  apertar(jogo, 'Space', 'Enter');
  assert.deepEqual(gravados(jogo.armazenamento), [recorde('BCD', 60), recorde('BCD', 50)]);
  assert.equal(jogo.cenas.atual().tipo, 'recordes');
  conferirTextos(jogo, ['1. BCD 60', '2. BCD 50'], 'na tabela');
});

test('A2 - as últimas iniciais ficam em "ultimas-iniciais" e valem depois de recarregar a página, e um valor estragado começa em "[A]AA"', () => {
  const outro = jogoCom();
  instalar(outro);
  perderCom(outro, 40);
  gravarComoBCD(outro);
  assert.equal(outro.armazenamento.ler('ultimas-iniciais'), 'BCD');
  const armazenamento = armazenamentoCom();
  armazenamento.gravar('ultimas-iniciais', 'XYZ');
  const recarregado = criarJogo({ armazenamento });
  instalar(recarregado);
  perderCom(recarregado, 30);
  assert.equal(recarregado.cenas.atual().tipo, 'iniciais');
  conferirTextos(recarregado, ['Novo recorde!', 'Pontos: 30', '[X]YZ'], 'depois de recarregar');
  for (const estragado of ['xyz', 'AB', 'ABCD', 'A1C', 42, ['B', 'C', 'D'], { iniciais: 'BCD' }]) {
    const jogo = jogoCom();
    jogo.armazenamento.gravar('ultimas-iniciais', estragado);
    instalar(jogo);
    perderCom(jogo, 30);
    conferirTextos(jogo, ['[A]AA'], `gravado: ${JSON.stringify(estragado)}`);
  }
});

test('A3 - sem últimas iniciais começa em "[A]AA", e depois valem as últimas gravadas, mesmo com menos pontos', () => {
  const jogo = jogoCom([recorde('ANA', 120)]);
  instalar(jogo);
  perderCom(jogo, 50);
  conferirTextos(jogo, ['[A]AA'], 'sem últimas iniciais');
  gravarComoBCD(jogo);
  perderCom(jogo, 20);
  apertar(jogo, 'ArrowDown');
  conferirTextos(jogo, ['[A]CD'], 'depois de voltar a primeira letra');
  apertar(jogo, 'Enter', 'Enter', 'KeyW');
  conferirTextos(jogo, ['AC[E]'], 'depois de avançar a terceira letra');
  apertar(jogo, 'Space');
  assert.deepEqual(gravados(jogo.armazenamento), [recorde('ANA', 120), recorde('BCD', 50), recorde('ACE', 20)]);
  perderCom(jogo, 30);
  conferirTextos(jogo, ['Pontos: 30', '[A]CE'], 'depois de gravar ACE com menos pontos');
});
