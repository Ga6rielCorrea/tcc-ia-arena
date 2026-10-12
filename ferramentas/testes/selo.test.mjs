import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { calcularSelo } from '../selo.mjs';

const pastas = [];
function pasta() {
  const p = mkdtempSync(join(tmpdir(), 'tcc-selo-'));
  pastas.push(p);
  return p;
}
function escrever(raiz, relativo, conteudo) {
  const alvo = join(raiz, relativo);
  mkdirSync(dirname(alvo), { recursive: true });
  writeFileSync(alvo, conteudo);
}
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

test('mesmo conteúdo dá o mesmo selo, qualquer que seja a ordem de criação', () => {
  const a = pasta();
  escrever(a, 'b.txt', '2');
  escrever(a, 'sub/a.txt', '1');
  const b = pasta();
  escrever(b, 'sub/a.txt', '1');
  escrever(b, 'b.txt', '2');
  assert.equal(calcularSelo(a).selo, calcularSelo(b).selo);
  assert.equal(calcularSelo(a).arquivos, 2);
  assert.match(calcularSelo(a).selo, /^[0-9a-f]{64}$/);
});

test('mudar um byte muda o selo', () => {
  const a = pasta();
  escrever(a, 'x.txt', 'abc');
  const antes = calcularSelo(a).selo;
  escrever(a, 'x.txt', 'abd');
  assert.notEqual(calcularSelo(a).selo, antes);
});

test('renomear um arquivo muda o selo', () => {
  const a = pasta();
  escrever(a, 'x.txt', 'abc');
  const antes = calcularSelo(a).selo;
  renameSync(join(a, 'x.txt'), join(a, 'y.txt'));
  assert.notEqual(calcularSelo(a).selo, antes);
});
