import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarSala, SALA_PADRAO, TAMANHO_BLOCO } from '../nucleo/sala.js';

test('a sala padrão tem 20 × 15 blocos, todas as linhas do mesmo tamanho', () => {
  assert.equal(SALA_PADRAO.length, 15);
  for (const linha of SALA_PADRAO) assert.equal(linha.length, 20);
  const sala = criarSala();
  assert.equal(sala.larguraPx, 640);
  assert.equal(sala.alturaPx, 480);
});

test('a borda da sala padrão é toda parede', () => {
  const sala = criarSala();
  for (let c = 0; c < 20; c += 1) {
    assert.equal(sala.ehParede(c, 0), true);
    assert.equal(sala.ehParede(c, 14), true);
  }
  for (let l = 0; l < 15; l += 1) {
    assert.equal(sala.ehParede(0, l), true);
    assert.equal(sala.ehParede(19, l), true);
  }
});

test('marcadores viram pontos em pixels', () => {
  const sala = criarSala();
  assert.deepEqual(sala.pontos('J'), [{ x: TAMANHO_BLOCO, y: TAMANHO_BLOCO, coluna: 1, linha: 1 }]);
  assert.equal(sala.pontos('i').length, 8);
  assert.deepEqual(sala.pontos('z'), []);
});

test('paredes viram retângulos de 32 px', () => {
  const sala = criarSala(['###', '#J#', '###']);
  assert.equal(sala.paredes.length, 8);
  assert.deepEqual(sala.paredes[0], { x: 0, y: 0, largura: 32, altura: 32 });
});

test('pontos devolve cópias que não alteram a sala', () => {
  const sala = criarSala();
  sala.pontos('i')[0].x = -999;
  assert.notEqual(sala.pontos('i')[0].x, -999);
});

test('mapa vazio ou com linhas desiguais é recusado', () => {
  assert.throws(() => criarSala([]), /vazio/);
  assert.throws(() => criarSala(['###', '##']), /mesmo tamanho/);
});
