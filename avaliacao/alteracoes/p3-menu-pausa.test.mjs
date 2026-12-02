import { textos } from '../bateria/apoio.mjs';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apertar, doModulo, doNucleo, passarJogo, soTextos, textosDaCena } from '../bateria/apoio.mjs';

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

const CONTAGEM = ['Reinicia em 3', 'Reinicia em 2', 'Reinicia em 1'];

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

const pedirReinicio = (jogo, tecla) => apertar(jogo, 'ArrowDown', 'Enter', 'ArrowDown', tecla);

function confereSemReiniciar(jogo, mundo, parado, contador) {
  assert.equal(contador.partidas, 0, 'a sala reiniciou antes da hora');
  assert.ok(jogo.mundo === mundo, 'a sala reiniciou antes da hora');
  assert.notEqual(jogo.cenas.atual().tipo, 'jogo', 'o menu fechou');
  assert.equal(mundo.tempoDeSala, parado, 'a partida andou durante a contagem');
}

function confereContagem(jogo, numero) {
  const atual = `Reinicia em ${numero}`;
  confereNaTela(jogo, { com: [atual], sem: ['Tem certeza?', ...CONTAGEM.filter((texto) => texto !== atual)] });
}

function confereSalaReiniciada(jogo, mundo, contador) {
  assert.equal(contador.partidas, 1, 'partidas novas');
  assert.ok(jogo.mundo !== mundo, 'nenhuma partida nova começou');
  assert.equal(jogo.cenas.tamanho(), 1, 'cenas empilhadas');
  assert.equal(jogo.cenas.atual().tipo, 'jogo');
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

test('A1 - "Sim" em "Reiniciar sala" troca a pergunta por "Reinicia em 3", "Reinicia em 2" e "Reinicia em 1" com a partida parada, e a sala só reinicia depois de 3 segundos', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  const parado = mundo.tempoDeSala;
  const contador = contarPartidas(jogo);
  pedirReinicio(jogo, 'Enter');
  for (const [segundos, numero] of [[0.5, 3], [1, 2], [1, 1]]) {
    passarJogo(jogo, segundos);
    confereSemReiniciar(jogo, mundo, parado, contador);
    confereContagem(jogo, numero);
  }
  passarJogo(jogo, 0.4);
  confereSemReiniciar(jogo, mundo, parado, contador);
  passarJogo(jogo, 0.2);
  confereSalaReiniciada(jogo, mundo, contador);
});

test('A2 - durante a contagem, as setas, Enter e Espaço não fazem nada, e a sala reinicia uma vez só', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  const parado = mundo.tempoDeSala;
  const contador = contarPartidas(jogo);
  pedirReinicio(jogo, 'Space');
  passarJogo(jogo, 1);
  apertar(jogo, 'ArrowUp', 'Enter', 'KeyW', 'Space', 'ArrowDown', 'KeyS', 'ArrowDown');
  passarJogo(jogo, 1.7);
  confereSemReiniciar(jogo, mundo, parado, contador);
  confereContagem(jogo, 1);
  passarJogo(jogo, 0.4);
  confereSalaReiniciada(jogo, mundo, contador);
});

test('A3 - Esc durante a contagem cancela, e o menu volta às opções em "Reiniciar sala" e pode contar de novo', () => {
  const jogo = abrirPausa();
  const mundo = jogo.mundo;
  const parado = mundo.tempoDeSala;
  const contador = contarPartidas(jogo);
  pedirReinicio(jogo, 'Enter');
  passarJogo(jogo, 1.5);
  apertar(jogo, 'ArrowDown', 'KeyS', 'Escape');
  passarJogo(jogo, 2);
  confereSemReiniciar(jogo, mundo, parado, contador);
  confereNasOpcoes(jogo, mundo, 'Reiniciar sala');
  confereNaTela(jogo, { sem: CONTAGEM });
  apertar(jogo, 'ArrowUp');
  confereSelecao(jogo, 'Continuar', 'Reiniciar sala');
  pedirReinicio(jogo, 'Enter');
  passarJogo(jogo, 0.5);
  confereContagem(jogo, 3);
  passarJogo(jogo, 2.4);
  confereSemReiniciar(jogo, mundo, parado, contador);
  passarJogo(jogo, 0.2);
  confereSalaReiniciada(jogo, mundo, contador);
});
