import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { analisarComEslint, arquivosDoModulo, duplicacao, LIMITE_MCCABE, linhasDeCodigo, medirModulo } from '../metricas.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
function pasta() {
  const p = mkdtempSync(join(tmpdir(), 'tcc-met-'));
  limpezas.push(() => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  return p;
}

const COMPLEXO = [
  'export function a(x) { if (x > 1) { return 1; } else if (x < 0) { return 2; } return 3; }',
  'export function b(lista) { let soma = 0; for (const v of lista) { if (v) soma += v; } return soma; }',
  'const naoUsada = 1;',
  'export function c(x) { return x ? 1 : 2; }',
  '',
].join('\n');

const BLOCO = ['  let total = 0;', '  for (const item of lista) {', '    if (item.ativo && item.valor > 0) {', '      total += item.valor * 2;', '    }', '  }', '  return total;', '}'];
const DUPLICADO = ['export function somaA(lista) {', ...BLOCO, 'export function somaB(lista) {', ...BLOCO, ''].join('\n');

test('linhasDeCodigo ignora linhas em branco e comentários', () => {
  const fonte = [
    '// comentário de linha',
    '',
    'const a = 1; // comentário no fim',
    '/* bloco',
    '   ainda bloco */',
    "const url = 'http://exemplo';",
    'const t = `linha 1',
    'linha 2`;',
    '   ',
  ].join('\n');
  assert.equal(linhasDeCodigo(fonte), 4);
});

test('ESLint mede a complexidade de cada função e conta os demais avisos', async () => {
  const p = pasta();
  writeFileSync(join(p, 'm.js'), COMPLEXO);
  const r = await analisarComEslint([join(p, 'm.js')], p);
  assert.deepEqual(r.complexidades, [3, 3, 2]);
  assert.equal(r.avisos, 1);
});

test('jscpd mede a duplicação', () => {
  const p = pasta();
  writeFileSync(join(p, 'dup.js'), DUPLICADO);
  writeFileSync(join(p, 'limpo.js'), COMPLEXO);
  assert.equal(duplicacao([join(p, 'dup.js')]), 50);
  assert.equal(duplicacao([join(p, 'limpo.js')]), 0);
});

test('medirModulo junta arquivo principal e subpasta e grava a linha no CSV', async () => {
  const raiz = criarRepoTemporario();
  limpezas.push(() => apagarRepo(raiz));
  const c = caminhos(raiz);
  writeFileSync(join(c.modulos, 'escudo.js'), COMPLEXO);
  mkdirSync(join(c.modulos, 'escudo'));
  writeFileSync(join(c.modulos, 'escudo', 'apoio.js'), 'export const x = 1;\n');
  writeFileSync(join(c.modulos, 'escudo', 'apoio.test.js'), 'export const ignorado = 1;\n');
  assert.equal(arquivosDoModulo(c, 'escudo').length, 2);
  const linha = await medirModulo(c, { par: 'p2', gemeo: 'escudo', tipo: 'tarefa', condicao: 'ia' }, { ts: '2026-10-27T10:00:00.000Z', commit: 'abc' });
  assert.equal(linha.funcoes, 3);
  assert.equal(linha.cc_max, 3);
  assert.equal(linha.cc_media, '2.67');
  assert.equal(linha.cc_acima_10, 0);
  assert.equal(linha.sloc, 5);
  assert.equal(lerCsv(c.metricas)[0].gemeo, 'escudo');
});

test('medirModulo conta as funções acima do limite de McCabe', async () => {
  const raiz = criarRepoTemporario();
  limpezas.push(() => apagarRepo(raiz));
  const c = caminhos(raiz);
  const condicoes = Array.from({ length: 10 }, (_, i) => `  if (x === ${i}) total += ${i};`);
  writeFileSync(join(c.modulos, 'turbo.js'), ['export function muitosCaminhos(x) {', '  let total = 0;', ...condicoes, '  return total;', '}', 'export function simples() {', '  return 1;', '}', ''].join('\n'));
  const linha = await medirModulo(c, { par: 'p2', gemeo: 'turbo', tipo: 'tarefa', condicao: 'sem-ia' }, { ts: '2026-10-27T10:00:00.000Z', commit: 'abc' });
  assert.equal(LIMITE_MCCABE, 10);
  assert.equal(linha.cc_max, 11);
  assert.equal(linha.cc_acima_10, 1);
  assert.equal(lerCsv(c.metricas)[0].cc_acima_10, '1');
});

test('módulo inexistente é um erro claro', async () => {
  const raiz = criarRepoTemporario();
  limpezas.push(() => apagarRepo(raiz));
  await assert.rejects(medirModulo(caminhos(raiz), { par: 'p2', gemeo: 'turbo', tipo: 'tarefa', condicao: 'sem-ia' }), /turbo/);
});
