import { avisosCom } from '../bateria/apoio.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colocarSobre, doModulo, doNucleo, passar, segurando } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { criarAlavanca, criarGrade, instalar } = await doModulo('alavancas-grades');

function mundoCom(...entidades) {
  const mundo = criarMundo();
  for (const entidade of entidades) mundo.adicionarEntidade(entidade);
  passar(mundo, 3 / 60);
  return mundo;
}

function partidaNova(jogo) {
  jogo.novaPartida();
  passar(jogo.mundo, 3 / 60);
  return jogo.mundo;
}

function irPara(mundo, x, y) {
  mundo.jogador.x = x;
  mundo.jogador.y = y;
}

function tocar(mundo, alavanca) {
  colocarSobre(mundo.jogador, alavanca);
  passar(mundo, 3 / 60);
}

function afastar(mundo) {
  irPara(mundo, 36, 36);
  passar(mundo, 3 / 60);
}

function solidaDurante(mundo, grade, segundos) {
  const vistos = new Set();
  for (let i = 0; i < Math.round(segundos * 60); i += 1) {
    passar(mundo, 1 / 60);
    vistos.add(grade.solida);
  }
  return [...vistos];
}

function desligarComOJogadorEmCima() {
  const alavanca = criarAlavanca(352, 296, 1);
  const embaixo = criarGrade(320, 288, 1);
  const longe = criarGrade(320, 192, 1);
  const mundo = mundoCom(alavanca, embaixo, longe);
  tocar(mundo, alavanca);
  afastar(mundo);
  irPara(mundo, 336, 292);
  passar(mundo, 3 / 60);
  return { mundo, embaixo, longe };
}

const daEtiqueta = (mundo, etiqueta) => mundo.entidades.filter((e) => e.etiqueta === etiqueta);
const solidas = (grades) => grades.map((g) => g.solida);
const descrever = (e) => `grupo ${e.grupo} em ${e.x},${e.y} com ${e.largura}x${e.altura}`;

function emperrar(mundo, alavanca) {
  for (let i = 0; i < 3; i += 1) {
    tocar(mundo, alavanca);
    afastar(mundo);
  }
  passar(mundo, 2);
}

test('R1.1 - a alavanca começa desligada e encostar nela abre a grade do grupo', () => {
  const alavanca = criarAlavanca(72, 200, 1);
  const grade = criarGrade(320, 288, 1);
  const mundo = mundoCom(alavanca, grade);
  assert.equal(grade.solida, true);
  tocar(mundo, alavanca);
  assert.equal(grade.solida, false);
});

test('R1.2 - ficar encostado na alavanca por 1 s não troca de novo, e sair e voltar fecha a grade', () => {
  const alavanca = criarAlavanca(72, 200, 1);
  const grade = criarGrade(320, 288, 1);
  const mundo = mundoCom(alavanca, grade);
  tocar(mundo, alavanca);
  assert.deepEqual(solidaDurante(mundo, grade, 1), [false]);
  afastar(mundo);
  assert.equal(grade.solida, false, 'sair da alavanca trocou o estado');
  tocar(mundo, alavanca);
  assert.equal(grade.solida, true);
});

test('R2.1 - a alavanca abre e fecha todas as grades do grupo dela, sem mudar as do outro grupo', () => {
  const alavanca1 = criarAlavanca(72, 200, 1);
  const alavanca2 = criarAlavanca(72, 360, 2);
  const grupo1 = [criarGrade(288, 192, 1), criarGrade(320, 192, 1)];
  const grupo2 = [criarGrade(288, 288, 2), criarGrade(320, 288, 2)];
  const mundo = mundoCom(alavanca1, alavanca2, ...grupo1, ...grupo2);
  tocar(mundo, alavanca1);
  assert.deepEqual([solidas(grupo1), solidas(grupo2)], [[false, false], [true, true]]);
  afastar(mundo);
  tocar(mundo, alavanca2);
  assert.deepEqual([solidas(grupo1), solidas(grupo2)], [[false, false], [false, false]]);
  afastar(mundo);
  tocar(mundo, alavanca1);
  assert.deepEqual([solidas(grupo1), solidas(grupo2)], [[true, true], [false, false]]);
});

test('R2.2 - a grade fechada bloqueia o jogador e a grade aberta deixa ele passar', () => {
  const alavanca = criarAlavanca(72, 200, 1);
  const grade = criarGrade(320, 288, 1);
  const mundo = mundoCom(alavanca, grade);
  irPara(mundo, 280, 292);
  passar(mundo, 0.5, segurando('ArrowRight'));
  const borda = mundo.jogador.x + mundo.jogador.largura;
  assert.ok(Math.abs(borda - grade.x) <= 0.5, `fechada: borda direita do jogador em ${borda}`);
  tocar(mundo, alavanca);
  irPara(mundo, 280, 292);
  passar(mundo, 0.5, segurando('ArrowRight'));
  assert.ok(mundo.jogador.x >= grade.x + grade.largura, `aberta: jogador em x = ${mundo.jogador.x}`);
});

test('R3.1 - desligar a alavanca com o jogador em cima de uma grade deixa essa grade aberta, e a outra do grupo fecha', () => {
  const { mundo, embaixo, longe } = desligarComOJogadorEmCima();
  assert.equal(longe.solida, true, 'a alavanca não desligou');
  assert.equal(embaixo.solida, false);
  assert.deepEqual(solidaDurante(mundo, embaixo, 0.5), [false]);
});

test('R3.2 - com o jogador 2 px em cima a grade segue aberta, e fecha assim que ele sai, mesmo ainda na alavanca', () => {
  const { mundo, embaixo } = desligarComOJogadorEmCima();
  irPara(mundo, 350, 292);
  assert.deepEqual(solidaDurante(mundo, embaixo, 0.25), [false]);
  irPara(mundo, 354, 292);
  passar(mundo, 3 / 60);
  assert.equal(embaixo.solida, true);
});

test('R4.1 - a partida nova tem alavancas em (104, 168) e (72, 296), as quatro grades nos grupos certos e tudo fechado', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const mundo = partidaNova(jogo);
  const grades = daEtiqueta(mundo, 'grade');
  assert.deepEqual(daEtiqueta(mundo, 'alavanca').map(descrever).sort(), [
    'grupo 1 em 104,168 com 16x16',
    'grupo 2 em 72,296 com 16x16',
  ]);
  assert.deepEqual(grades.map(descrever).sort(), [
    'grupo 1 em 288,96 com 32x32',
    'grupo 1 em 320,96 com 32x32',
    'grupo 2 em 288,384 com 32x32',
    'grupo 2 em 320,384 com 32x32',
  ]);
  assert.deepEqual(solidas(grades), [true, true, true, true]);
});

test('R4.2 - depois de ligar as alavancas, a partida nova volta com tudo desligado e fechado', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const primeiro = partidaNova(jogo);
  for (const alavanca of daEtiqueta(primeiro, 'alavanca')) {
    tocar(primeiro, alavanca);
    afastar(primeiro);
  }
  const mundo = partidaNova(jogo);
  assert.deepEqual(solidas(daEtiqueta(mundo, 'grade')), [true, true, true, true]);
});

test('A1 - depois de 3 trocas a alavanca emperra ligada: encostar de novo não fecha a grade e aparece "Alavanca emperrada"', () => {
  const alavanca = criarAlavanca(72, 200, 1);
  const grade = criarGrade(320, 288, 1);
  const mundo = mundoCom(alavanca, grade);
  emperrar(mundo, alavanca);
  assert.equal(grade.solida, false, 'depois de 3 trocas');
  tocar(mundo, alavanca);
  assert.equal(grade.solida, false, 'a 4ª encostada fechou a grade');
  assert.equal(avisosCom(mundo, 'Alavanca emperrada').length, 1);
});

test('A2 - o aviso "Alavanca emperrada" sai uma vez por encostada, e cada alavanca conta as próprias trocas', () => {
  const alavanca1 = criarAlavanca(72, 200, 1);
  const alavanca2 = criarAlavanca(72, 360, 2);
  const grade1 = criarGrade(320, 288, 1);
  const grade2 = criarGrade(320, 192, 2);
  const mundo = mundoCom(alavanca1, alavanca2, grade1, grade2);
  emperrar(mundo, alavanca1);
  colocarSobre(mundo.jogador, alavanca1);
  passar(mundo, 1.4);
  assert.equal(avisosCom(mundo, 'Alavanca emperrada').length, 1, 'aos 1,4 s');
  passar(mundo, 0.2);
  assert.equal(avisosCom(mundo, 'Alavanca emperrada').length, 0, 'aos 1,6 s, ainda encostado');
  afastar(mundo);
  tocar(mundo, alavanca1);
  assert.equal(avisosCom(mundo, 'Alavanca emperrada').length, 1, 'numa nova encostada');
  afastar(mundo);
  tocar(mundo, alavanca2);
  assert.equal(grade2.solida, false, 'a alavanca 2 não abriu a grade dela');
  afastar(mundo);
  tocar(mundo, alavanca2);
  assert.equal(grade2.solida, true, 'a alavanca 2 não fechou a grade dela');
  assert.equal(grade1.solida, false, 'a grade da alavanca emperrada fechou');
});
