import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { anexarCsv, gravarCsv, lerCsv, linhaCsv, numero } from '../lib/csv.mjs';

const pasta = mkdtempSync(join(tmpdir(), 'tcc-csv-'));
after(() => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

test('linhaCsv protege aspas, vírgulas, ponto e vírgula e quebras de linha', () => {
  assert.equal(linhaCsv(['a', 'b,c', 'd"e', 'f\ng', 'h;i', null]), 'a,"b,c","d""e","f\ng","h;i",');
});

test('anexarCsv cria o cabeçalho uma vez e lerCsv devolve objetos', () => {
  const arquivo = join(pasta, 'a.csv');
  anexarCsv(arquivo, ['ts', 'texto'], { ts: '1', texto: 'olá, mundo' });
  anexarCsv(arquivo, ['ts', 'texto'], { ts: '2', texto: 'aspas "duplas"' });
  assert.deepEqual(lerCsv(arquivo), [{ ts: '1', texto: 'olá, mundo' }, { ts: '2', texto: 'aspas "duplas"' }]);
});

test('lerCsv aceita arquivo salvo pelo Excel em português (BOM, ponto e vírgula, CRLF)', () => {
  const arquivo = join(pasta, 'excel.csv');
  writeFileSync(arquivo, '\uFEFFpar;gemeo;otimista\r\np1;escudo;40\r\np1;turbo;45\r\n', 'utf8');
  assert.deepEqual(lerCsv(arquivo), [{ par: 'p1', gemeo: 'escudo', otimista: '40' }, { par: 'p1', gemeo: 'turbo', otimista: '45' }]);
});

test('arquivo inexistente vira lista vazia', () => {
  assert.deepEqual(lerCsv(join(pasta, 'nao-existe.csv')), []);
});

test('gravarCsv reescreve o arquivo inteiro', () => {
  const arquivo = join(pasta, 'g.csv');
  gravarCsv(arquivo, ['a'], [{ a: 1 }, { a: 2 }]);
  gravarCsv(arquivo, ['a'], [{ a: 3 }]);
  assert.deepEqual(lerCsv(arquivo), [{ a: '3' }]);
});

test('numero aceita vírgula decimal e devolve NaN para texto', () => {
  assert.equal(numero('1,5'), 1.5);
  assert.equal(numero(' 42 '), 42);
  assert.ok(Number.isNaN(numero('abc')));
});
