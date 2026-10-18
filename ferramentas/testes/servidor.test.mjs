import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { criarServidor } from '../servidor.mjs';

const RAIZ_JOGO = fileURLToPath(new URL('../../jogo/', import.meta.url));
let servidor;
let base;

before(async () => {
  servidor = criarServidor(RAIZ_JOGO);
  await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => new Promise((resolve) => servidor.close(resolve)));

test('a raiz devolve o index.html', async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(await r.text(), /<canvas id="tela"/);
});

test('arquivos .js saem como JavaScript e sem cache', async () => {
  const r = await fetch(`${base}/principal.js`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/javascript/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('arquivo inexistente devolve 404', async () => {
  assert.equal((await fetch(`${base}/nada.js`)).status, 404);
});

test('não é possível sair da pasta do jogo', async () => {
  const r = await fetch(`${base}/%2e%2e/package.json`);
  assert.ok(r.status === 403 || r.status === 404);
  assert.doesNotMatch(await r.text(), /"devDependencies"/);
});
