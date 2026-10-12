import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarTeclado, direcao, foiPressionadaAlguma, TECLAS } from '../nucleo/teclado.js';

test('tecla pressionada aparece como segurada e como toque novo', () => {
  const t = criarTeclado();
  t.pressionar('Enter');
  assert.equal(t.estaPressionada('Enter'), true);
  assert.equal(t.foiPressionada('Enter'), true);
});

test('auto-repetição do navegador não gera novo toque', () => {
  const t = criarTeclado();
  t.pressionar('Enter');
  t.fimDoQuadro();
  t.pressionar('Enter');
  assert.equal(t.foiPressionada('Enter'), false);
  assert.equal(t.estaPressionada('Enter'), true);
});

test('toque rápido, solto antes do quadro, ainda conta como toque', () => {
  const t = criarTeclado();
  t.pressionar('Space');
  t.soltar('Space');
  assert.equal(t.estaPressionada('Space'), false);
  assert.equal(t.foiPressionada('Space'), true);
});

test('fimDoQuadro limpa os toques novos e mantém as teclas seguradas', () => {
  const t = criarTeclado();
  t.pressionar('KeyA');
  t.fimDoQuadro();
  assert.equal(t.foiPressionada('KeyA'), false);
  assert.equal(t.estaPressionada('KeyA'), true);
});

test('direcao combina setas e WASD e cancela opostos', () => {
  const t = criarTeclado();
  t.pressionar('ArrowRight');
  t.pressionar('KeyS');
  assert.deepEqual(direcao(t), { x: 1, y: 1 });
  t.pressionar('ArrowLeft');
  assert.deepEqual(direcao(t), { x: 0, y: 1 });
});

test('soltarTodas zera tudo (janela perdeu o foco)', () => {
  const t = criarTeclado();
  t.pressionar('KeyW');
  t.soltarTodas();
  assert.equal(t.estaPressionada('KeyW'), false);
  assert.equal(t.foiPressionada('KeyW'), false);
});

test('foiPressionadaAlguma confere uma lista de códigos', () => {
  const t = criarTeclado();
  t.pressionar('Escape');
  assert.equal(foiPressionadaAlguma(t, TECLAS.voltar), true);
  assert.equal(foiPressionadaAlguma(t, TECLAS.confirmar), false);
});
