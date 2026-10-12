import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarTeclado } from '../nucleo/teclado.js';
import { criarTelaTexto } from '../nucleo/tela-texto.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';

test('Enter, Espaço ou Esc chamam aoVoltar', () => {
  for (const tecla of ['Enter', 'Space', 'Escape']) {
    let voltou = 0;
    const tela = criarTelaTexto({ titulo: 'T', aoVoltar: () => { voltou += 1; } });
    const t = criarTeclado();
    t.pressionar(tecla);
    tela.atualizar(1 / 60, t);
    assert.equal(voltou, 1, tecla);
  }
});

test('outras teclas não fazem nada', () => {
  let voltou = 0;
  const tela = criarTelaTexto({ titulo: 'T', aoVoltar: () => { voltou += 1; } });
  const t = criarTeclado();
  t.pressionar('KeyA');
  tela.atualizar(1 / 60, t);
  assert.equal(voltou, 0);
});

test('desenha o título e as linhas', () => {
  const ctx = criarCtxFalso();
  criarTelaTexto({ titulo: 'Instruções', linhas: ['linha 1', 'linha 2'] }).desenhar(ctx);
  const textos = textosDesenhados(ctx);
  assert.ok(textos.includes('Instruções'));
  assert.ok(textos.includes('linha 2'));
});
