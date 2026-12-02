import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apertar, doModulo, doNucleo, passarJogo, soTextos, textosDaCena } from './apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMenuPausa, instalar } = await doModulo('menu-pausa');

const cenaVazia = (tipo) => ({ tipo, atualizar() {}, desenhar() {} });

function abrirPausa() {
  const jogo = criarJogo();
  jogo.criarCenaInicial = () => cenaVazia('tela-inicial');
  jogo.novaPartida();
  passarJogo(jogo, 0.5);
  jogo.cenas.empilhar(criarMenuPausa(jogo));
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

function confereMenuAberto(jogo) {
  assert.equal(jogo.cenas.tamanho(), 2, 'cenas empilhadas');
  assert.equal(jogo.cenas.atual().tipo, 'menu-pausa');
}

function confereNaPartida(jogo, mundo) {
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
  assert.ok(jogo.mundo === mundo, 'a partida foi trocada por outra');
}

function confereNasOpcoes(jogo, mundo, selecionada) {
  confereMenuAberto(jogo);
  assert.ok(jogo.mundo === mundo, 'a partida foi trocada por outra');
  confereDesenhados(jogo, { com: [`> ${selecionada}`], sem: ['Tem certeza?'] });
}

function confereTempoDeSala(mundo, esperado) {
  assert.ok(Math.abs(mundo.tempoDeSala - esperado) < 0.1, `tempo da sala ${mundo.tempoDeSala}, esperado perto de ${esperado}`);
}

test('R1.1 - o menu desenha "Pausa" e "Continuar", "Reiniciar sala" e "Sair para o menu", nessa ordem, com "> Continuar"', () => {
  const jogo = abrirPausa();
  confereDesenhados(jogo, { com: ['Pausa', '> Continuar', 'Reiniciar sala', 'Sair para o menu'], sem: ['> Reiniciar sala', '> Sair para o menu'] });
  confereOrdem(jogo, '> Continuar', 'Reiniciar sala', 'Sair para o menu');
});

test('R1.2 - instalado, Esc na partida abre o menu por cima sem o mundo andar, e cada abertura começa em "Continuar"', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  passarJogo(jogo, 0.5);
  const parado = jogo.mundo.tempoDeSala;
  apertar(jogo, 'Escape');
  confereMenuAberto(jogo);
  assert.equal(jogo.mundo.tempoDeSala, parado);
  apertar(jogo, 'ArrowDown');
  jogo.cenas.desempilhar();
  apertar(jogo, 'Escape');
  confereMenuAberto(jogo);
  confereSelecao(jogo, 'Continuar', 'Reiniciar sala');
});

test('R2.1 - seta para baixo e S descem uma opção, seta para cima e W sobem uma', () => {
  const jogo = abrirPausa();
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Reiniciar sala', 'Continuar');
  apertar(jogo, 'KeyS');
  confereSelecao(jogo, 'Sair para o menu', 'Reiniciar sala');
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Reiniciar sala', 'Sair para o menu');
  apertar(jogo, 'KeyW');
  confereSelecao(jogo, 'Continuar', 'Reiniciar sala');
});

test('R2.2 - para cima na primeira opção vai para a última, e para baixo na última volta à primeira', () => {
  const jogo = abrirPausa();
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Sair para o menu', 'Continuar');
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Continuar', 'Sair para o menu');
  apertar(jogo, 'KeyW');
  confereSelecao(jogo, 'Sair para o menu', 'Continuar');
  apertar(jogo, 'KeyS');
  confereSelecao(jogo, 'Continuar', 'Sair para o menu');
});

test('R3.1 - Enter ou Espaço em "Continuar" fecham o menu, e a mesma partida segue de onde parou', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  const parado = mundo.tempoDeSala;
  passarJogo(jogo, 0.5);
  assert.equal(mundo.tempoDeSala, parado);
  apertar(jogo, 'Enter');
  confereNaPartida(jogo, mundo);
  passarJogo(jogo, 0.5);
  confereTempoDeSala(mundo, parado + 0.5);
  jogo.cenas.empilhar(criarMenuPausa(jogo));
  apertar(jogo, 'Space');
  confereNaPartida(jogo, mundo);
});

test('R3.2 - Esc fecha o menu mesmo com "Reiniciar sala" ou "Sair para o menu" selecionada, e a partida segue', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  const parado = mundo.tempoDeSala;
  apertar(jogo, 'ArrowDown', 'Escape');
  confereNaPartida(jogo, mundo);
  passarJogo(jogo, 0.5);
  confereTempoDeSala(mundo, parado + 0.5);
  jogo.cenas.empilhar(criarMenuPausa(jogo));
  apertar(jogo, 'ArrowDown', 'ArrowDown', 'Escape');
  confereNaPartida(jogo, mundo);
});

test('R4.1 - "Reiniciar sala" pergunta "Tem certeza?" começando em "Não", e "Sim" começa uma partida nova', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  apertar(jogo, 'ArrowDown', 'Enter');
  confereMenuAberto(jogo);
  assert.ok(jogo.mundo === mundo, 'a sala reiniciou sem confirmação');
  confereDesenhados(jogo, { com: ['Tem certeza?', '> Não'], sem: ['> Sim'] });
  apertar(jogo, 'KeyW');
  confereSelecao(jogo, 'Sim', 'Não');
  apertar(jogo, 'KeyS');
  confereSelecao(jogo, 'Não', 'Sim');
  apertar(jogo, 'ArrowDown');
  confereSelecao(jogo, 'Sim', 'Não');
  apertar(jogo, 'Space');
  assert.ok(jogo.mundo !== mundo, 'nenhuma partida nova começou');
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
});

test('R4.2 - em "Sair para o menu", "Não" e Esc voltam às opções na mesma opção, e "Sim" volta ao início', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  apertar(jogo, 'ArrowDown', 'ArrowDown', 'Space');
  confereMenuAberto(jogo);
  confereDesenhados(jogo, { com: ['Tem certeza?', '> Não'], sem: ['> Sim'] });
  apertar(jogo, 'Enter');
  confereNasOpcoes(jogo, mundo, 'Sair para o menu');
  apertar(jogo, 'Enter', 'ArrowDown');
  confereSelecao(jogo, 'Sim', 'Não');
  apertar(jogo, 'Escape');
  confereNasOpcoes(jogo, mundo, 'Sair para o menu');
  apertar(jogo, 'Enter');
  confereSelecao(jogo, 'Não', 'Sim');
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Sim', 'Não');
  apertar(jogo, 'Enter');
  assert.equal(jogo.cenas.atual().tipo, 'tela-inicial');
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
});
