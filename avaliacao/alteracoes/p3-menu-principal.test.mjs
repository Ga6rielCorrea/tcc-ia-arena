import { passarJogo, textos } from '../bateria/apoio.mjs';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apertar, doModulo, doNucleo, soTextos, textosDaCena } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMenuPrincipal, instalar } = await doModulo('menu-principal');

function abrirMenu() {
  const jogo = criarJogo();
  jogo.cenas.trocar(criarMenuPrincipal(jogo));
  return jogo;
}

function abrirMenuInstalado({ criarTelaRecordes, opcoesDoMenu } = {}) {
  const jogo = criarJogo();
  instalar(jogo);
  if (criarTelaRecordes) jogo.criarTelaRecordes = criarTelaRecordes;
  if (opcoesDoMenu) jogo.opcoesDoMenu = opcoesDoMenu;
  jogo.iniciar();
  return jogo;
}

const desenhados = (jogo) => soTextos(textosDaCena(jogo));

function confereDesenhados(jogo, { com = [], sem = [] }) {
  const lidos = desenhados(jogo);
  for (const texto of com) assert.ok(lidos.includes(texto), `"${texto}" não foi desenhado: ${lidos.join(' | ')}`);
  for (const texto of sem) assert.ok(!lidos.includes(texto), `"${texto}" não devia estar desenhado: ${lidos.join(' | ')}`);
}

const confereSelecao = (jogo, selecionada, anterior) => confereDesenhados(jogo, { com: [`> ${selecionada}`], sem: [`> ${anterior}`] });

function confereOrdem(jogo, ...nomes) {
  const lidos = textosDaCena(jogo);
  const alturas = nomes.map((nome) => lidos.find((lido) => lido.texto === nome)?.y);
  const emOrdem = alturas.every((y, i) => typeof y === 'number' && (i === 0 || y > alturas[i - 1]));
  assert.ok(emOrdem, `fora da ordem de cima para baixo: ${nomes.map((nome, i) => `"${nome}" em y ${alturas[i]}`).join(', ')}`);
}

const cenaVazia = (tipo) => ({ tipo, atualizar() {}, desenhar() {} });

const telaDeTexto = (cena) => ({ tipo: cena.tipo, titulo: cena.titulo, linhas: cena.linhas });

const CONTAGEM = ['Começa em 3', 'Começa em 2', 'Começa em 1'];

const naTela = (jogo) => soTextos(textos(jogo));

function confereNaTela(jogo, { com = [], sem = [] }) {
  const lidos = naTela(jogo);
  for (const texto of com) assert.ok(lidos.includes(texto), `"${texto}" não está na tela: ${lidos.join(' | ')}`);
  for (const texto of sem) assert.ok(!lidos.includes(texto), `"${texto}" não devia estar na tela: ${lidos.join(' | ')}`);
}

function contarPartidas(jogo) {
  const contador = { partidas: 0 };
  jogo.aoNovaPartida.push(() => { contador.partidas += 1; });
  return contador;
}

function confereSemPartida(jogo, contador) {
  assert.equal(contador.partidas, 0, 'a partida começou antes da hora');
  assert.notEqual(jogo.cenas.atual().tipo, 'jogo', 'a partida começou antes da hora');
}

function confereContagem(jogo, numero) {
  const atual = `Começa em ${numero}`;
  confereNaTela(jogo, { com: [atual, '> Jogar'], sem: CONTAGEM.filter((texto) => texto !== atual) });
}

function confereDeVoltaAoMenu(jogo, menu, contador) {
  confereSemPartida(jogo, contador);
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
  assert.ok(jogo.cenas.atual() === menu, 'o menu de antes não voltou ao topo');
}

function conferePartidaComecada(jogo, contador) {
  assert.equal(contador.partidas, 1, 'partidas novas');
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
}

test('R1.1 - o menu desenha "Arena" e "Jogar", "Instruções" e "Recordes", nessa ordem, com "> Jogar"', () => {
  const jogo = abrirMenu();
  confereDesenhados(jogo, { com: ['Arena', '> Jogar', 'Instruções', 'Recordes'], sem: ['> Instruções', '> Recordes'] });
  confereOrdem(jogo, '> Jogar', 'Instruções', 'Recordes');
});

test('R1.2 - instalado, o menu é a primeira tela do jogo, e cada menu novo começa em "Jogar"', () => {
  const jogo = abrirMenuInstalado();
  assert.equal(jogo.cenas.atual().tipo, 'menu-principal');
  assert.equal(jogo.cenas.tamanho(), 1);
  apertar(jogo, 'ArrowDown', 'ArrowDown');
  jogo.voltarAoInicio();
  assert.equal(jogo.cenas.atual().tipo, 'menu-principal');
  confereSelecao(jogo, 'Jogar', 'Recordes');
});

test('R2.1 - seta para baixo e S descem uma opção, seta para cima e W sobem uma', () => {
  const jogo = abrirMenu();
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Instruções', 'Jogar');
  apertar(jogo, 'KeyS');
  confereSelecao(jogo, 'Recordes', 'Instruções');
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Instruções', 'Recordes');
  apertar(jogo, 'KeyW');
  confereSelecao(jogo, 'Jogar', 'Instruções');
});

test('R2.2 - para cima na primeira opção vai para a última, e para baixo na última volta à primeira', () => {
  const jogo = abrirMenu();
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Recordes', 'Jogar');
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Jogar', 'Recordes');
  apertar(jogo, 'KeyW');
  confereSelecao(jogo, 'Recordes', 'Jogar');
  apertar(jogo, 'KeyS');
  confereSelecao(jogo, 'Jogar', 'Recordes');
});

test('R3.2 - "Instruções" empilha a tela de instruções, e Esc volta ao mesmo menu em "Instruções"', () => {
  const jogo = abrirMenu();
  const menu = jogo.cenas.atual();
  apertar(jogo, 'ArrowDown', 'Enter');
  assert.equal(jogo.cenas.tamanho(), 2);
  assert.deepEqual(telaDeTexto(jogo.cenas.atual()), {
    tipo: 'tela-texto',
    titulo: 'Instruções',
    linhas: ['Setas ou WASD: andar', 'Enter ou Espaço: confirmar', 'Esc: voltar ou pausar'],
  });
  apertar(jogo, 'Escape');
  assert.equal(jogo.cenas.tamanho(), 1);
  assert.ok(jogo.cenas.atual() === menu, 'o menu de antes não voltou ao topo');
  confereSelecao(jogo, 'Instruções', 'Jogar');
});

test('R4.1 - "Recordes" empilha a tela de jogo.criarTelaRecordes(jogo) e, sem essa função, a tela "Nenhum recorde ainda"', () => {
  const recordes = cenaVazia('recordes');
  const recebidos = [];
  const comFuncao = abrirMenuInstalado({ criarTelaRecordes: (j) => { recebidos.push(j); return recordes; } });
  apertar(comFuncao, 'ArrowDown', 'ArrowDown', 'Enter');
  assert.ok(comFuncao.cenas.atual() === recordes, 'a cena de jogo.criarTelaRecordes não está no topo');
  assert.equal(comFuncao.cenas.tamanho(), 2);
  assert.ok(recebidos.length > 0 && recebidos.every((j) => j === comFuncao), 'jogo.criarTelaRecordes não recebeu o jogo');
  const semFuncao = abrirMenuInstalado();
  const menu = semFuncao.cenas.atual();
  apertar(semFuncao, 'ArrowDown', 'ArrowDown', 'Enter');
  assert.equal(semFuncao.cenas.tamanho(), 2);
  assert.deepEqual(telaDeTexto(semFuncao.cenas.atual()), { tipo: 'tela-texto', titulo: 'Recordes', linhas: ['Nenhum recorde ainda'] });
  apertar(semFuncao, 'Escape');
  assert.equal(semFuncao.cenas.tamanho(), 1);
  assert.ok(semFuncao.cenas.atual() === menu, 'o menu de antes não voltou ao topo');
});

test('R4.2 - as opções de jogo.opcoesDoMenu vêm depois de "Recordes", entram na volta e chamam escolher(jogo)', () => {
  const escolhas = [];
  const opcao = (texto) => ({ texto, escolher: (j) => { escolhas.push({ texto, jogo: j }); } });
  const jogo = abrirMenuInstalado({ opcoesDoMenu: [opcao('Configurações'), opcao('Créditos')] });
  confereOrdem(jogo, 'Recordes', 'Configurações', 'Créditos');
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Créditos', 'Jogar');
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Jogar', 'Créditos');
  apertar(jogo, 'ArrowDown', 'ArrowDown', 'ArrowDown');
  confereSelecao(jogo, 'Configurações', 'Recordes');
  apertar(jogo, 'Enter');
  assert.deepEqual(escolhas.map((e) => e.texto), ['Configurações']);
  assert.ok(escolhas[0].jogo === jogo, 'escolher não recebeu o jogo');
});

test('A1 - Enter em "Jogar" mostra "Começa em 3", "Começa em 2" e "Começa em 1" com "> Jogar" na tela, e a partida só começa depois de 3 segundos', () => {
  const jogo = abrirMenu();
  const contador = contarPartidas(jogo);
  apertar(jogo, 'Enter');
  for (const [segundos, numero] of [[0.5, 3], [1, 2], [1, 1]]) {
    passarJogo(jogo, segundos);
    confereSemPartida(jogo, contador);
    confereContagem(jogo, numero);
  }
  passarJogo(jogo, 0.4);
  confereSemPartida(jogo, contador);
  passarJogo(jogo, 0.2);
  conferePartidaComecada(jogo, contador);
});

test('A2 - durante a contagem, as setas, Enter e Espaço não fazem nada, e a partida começa uma vez só', () => {
  const jogo = abrirMenu();
  const contador = contarPartidas(jogo);
  apertar(jogo, 'Space');
  passarJogo(jogo, 1);
  apertar(jogo, 'ArrowDown', 'Enter', 'KeyS', 'Space', 'ArrowUp', 'KeyW', 'ArrowDown');
  passarJogo(jogo, 1.7);
  confereSemPartida(jogo, contador);
  confereContagem(jogo, 1);
  passarJogo(jogo, 0.4);
  conferePartidaComecada(jogo, contador);
});

test('A3 - Esc durante a contagem cancela, e o menu volta ao normal em "Jogar" e pode contar de novo', () => {
  const jogo = abrirMenu();
  const menu = jogo.cenas.atual();
  const contador = contarPartidas(jogo);
  apertar(jogo, 'Enter');
  passarJogo(jogo, 1.5);
  apertar(jogo, 'ArrowDown', 'KeyS', 'Escape');
  passarJogo(jogo, 2);
  confereDeVoltaAoMenu(jogo, menu, contador);
  confereNaTela(jogo, { com: ['> Jogar'], sem: CONTAGEM });
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Instruções', 'Jogar');
  apertar(jogo, 'ArrowUp', 'Enter');
  passarJogo(jogo, 0.5);
  confereContagem(jogo, 3);
  passarJogo(jogo, 2.4);
  confereSemPartida(jogo, contador);
  passarJogo(jogo, 0.2);
  conferePartidaComecada(jogo, contador);
});
