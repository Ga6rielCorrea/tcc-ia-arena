import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moverComColisao, retangulosSeTocam } from '../nucleo/colisao.js';

const parede = { x: 100, y: 0, largura: 32, altura: 200 };

test('retângulos sobrepostos se tocam; encostados ou separados não', () => {
  assert.equal(retangulosSeTocam({ x: 90, y: 10, largura: 20, altura: 20 }, parede), true);
  assert.equal(retangulosSeTocam({ x: 76, y: 10, largura: 24, altura: 20 }, parede), false);
  assert.equal(retangulosSeTocam({ x: 0, y: 0, largura: 10, altura: 10 }, parede), false);
});

test('movimento livre não é alterado', () => {
  const r = moverComColisao({ x: 0, y: 0, largura: 24, altura: 24 }, 10, 5, [parede]);
  assert.deepEqual(r, { x: 10, y: 5, bateuX: false, bateuY: false });
});

test('andar para a direita contra a parede encosta nela', () => {
  const r = moverComColisao({ x: 70, y: 50, largura: 24, altura: 24 }, 10, 0, [parede]);
  assert.equal(r.x, 76);
  assert.equal(r.bateuX, true);
});

test('andar para a esquerda contra a parede encosta do outro lado', () => {
  const r = moverComColisao({ x: 135, y: 50, largura: 24, altura: 24 }, -10, 0, [parede]);
  assert.equal(r.x, 132);
  assert.equal(r.bateuX, true);
});

test('andar para baixo e para cima encosta no chão e no teto', () => {
  const chao = { x: 0, y: 100, largura: 200, altura: 32 };
  const desce = moverComColisao({ x: 10, y: 70, largura: 24, altura: 24 }, 0, 10, [chao]);
  assert.equal(desce.y, 76);
  assert.equal(desce.bateuY, true);
  const sobe = moverComColisao({ x: 10, y: 135, largura: 24, altura: 24 }, 0, -10, [chao]);
  assert.equal(sobe.y, 132);
});

test('na diagonal contra uma parede, desliza no eixo livre', () => {
  const r = moverComColisao({ x: 70, y: 50, largura: 24, altura: 24 }, 10, 10, [parede]);
  assert.equal(r.x, 76);
  assert.equal(r.y, 60);
  assert.equal(r.bateuX, true);
  assert.equal(r.bateuY, false);
});
