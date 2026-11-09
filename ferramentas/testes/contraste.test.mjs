import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contraste, CORES_POR_NOME, coresDaBase, coresNoCodigo, formatarContraste, lerCor } from '../lib/contraste.mjs';

test('lerCor entende hex e rgb e recusa o resto', () => {
  assert.deepEqual(lerCor('#4aa8ff'), { r: 74, g: 168, b: 255, a: 1 });
  assert.deepEqual(lerCor('#fff'), { r: 255, g: 255, b: 255, a: 1 });
  assert.equal(lerCor('#00000080').a, 128 / 255);
  assert.deepEqual(lerCor('rgba(0, 0, 0, 0.6)'), { r: 0, g: 0, b: 0, a: 0.6 });
  assert.deepEqual(lerCor('rgb(10,20,30)'), { r: 10, g: 20, b: 30, a: 1 });
  assert.equal(lerCor('azul'), null);
  assert.equal(lerCor('#12'), null);
});

test('contraste segue a WCAG 2.2', () => {
  assert.ok(Math.abs(contraste('#000000', '#ffffff') - 21) < 1e-9);
  assert.equal(contraste('#ffffff', '#ffffff'), 1);
  assert.equal(contraste('#777777', '#ffffff').toFixed(2), '4.48');
  assert.equal(contraste('#4aa8ff', '#1b1f2a'), contraste('#1b1f2a', '#4aa8ff'));
  assert.equal(contraste('rgba(0, 0, 0, 0.6)', '#ffffff'), contraste('#666666', '#ffffff'));
  assert.throws(() => contraste('azul', '#fff'), /cor inválida: azul/);
  assert.equal(formatarContraste(4.4789), '4,48:1');
});

test('coresDaBase e coresNoCodigo acham as cores do módulo', () => {
  const base = coresDaBase("export const CORES = {\n  fundo: '#1b1f2a',\n  texto: '#f5f5f5',\n  painel: 'rgba(0, 0, 0, 0.6)',\n};\n");
  assert.deepEqual(base, { fundo: '#1b1f2a', texto: '#f5f5f5', painel: 'rgba(0, 0, 0, 0.6)' });
  const fonte = "ctx.fillStyle = '#4aa8ff'; texto(ctx, 'Escudo', 1, 2, CORES.texto); el('#tela'); ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.fillStyle = '#4aa8ff'; x(CORES.nada);";
  const cores = coresNoCodigo(fonte, base);
  assert.deepEqual(cores.map((c) => c.origem), ['#4aa8ff', 'CORES.texto', 'rgba(255, 255, 255, 0.5)']);
  assert.deepEqual(cores[1].cor, { r: 245, g: 245, b: 245, a: 1 });
});

test('cores por nome, hsl e a sintaxe nova de rgb', () => {
  assert.equal(CORES_POR_NOME.size, 148);
  assert.equal(CORES_POR_NOME.get('green'), '008000');
  assert.equal(CORES_POR_NOME.get('grey'), CORES_POR_NOME.get('gray'));
  assert.deepEqual(lerCor('white'), { r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(lerCor('RebeccaPurple'), { r: 102, g: 51, b: 153, a: 1 });
  assert.deepEqual(lerCor('rgb(255 0 0 / 50%)'), { r: 255, g: 0, b: 0, a: 0.5 });
  assert.deepEqual(lerCor('rgba(0, 0, 0, 40%)'), { r: 0, g: 0, b: 0, a: 0.4 });
  assert.deepEqual(lerCor('hsl(240, 100%, 50%)'), { r: 0, g: 0, b: 255, a: 1 });
  assert.deepEqual(lerCor('hsl(0 0% 100% / 0.5)'), { r: 255, g: 255, b: 255, a: 0.5 });
  assert.equal(lerCor('transparent'), null);
  assert.equal(contraste('white', '#1b1f2a'), contraste('#ffffff', '#1b1f2a'));
  const fonte = "ctx.fillStyle = 'white'; const tipo = 'escudo'; ctx.strokeStyle = \"gold\"; ctx.fillStyle = 'hsl(240, 100%, 50%)'; ctx.fillStyle = `rgb(0 0 0 / 40%)`;";
  assert.deepEqual(coresNoCodigo(fonte, {}).map((c) => c.origem), ['white', 'gold', 'hsl(240, 100%, 50%)', 'rgb(0 0 0 / 40%)']);
});
