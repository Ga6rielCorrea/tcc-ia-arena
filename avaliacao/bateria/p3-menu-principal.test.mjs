import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apertar, doModulo, doNucleo, soTextos, textosDaCena } from './apoio.mjs';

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

test('R3.1 - Enter ou Espaço em "Jogar" começam a partida', () => {
  for (const tecla of ['Enter', 'Space']) {
    const jogo = abrirMenu();
    let partidas = 0;
    jogo.aoNovaPartida.push(() => { partidas += 1; });
    apertar(jogo, tecla);
    assert.equal(partidas, 1, `${tecla}: partidas novas`);
    assert.equal(jogo.cenas.atual().tipo, 'jogo', tecla);
    assert.equal(jogo.cenas.tamanho(), 1, tecla);
  }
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
