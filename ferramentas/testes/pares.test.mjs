import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { caminhos, pastaDeProjetoClaude } from '../lib/caminhos.mjs';
import { buscarGemeo, buscarPar, PARES, proximoPar } from '../pares.mjs';

test('7 pares, 14 gêmeos com ids únicos e seguros para arquivo', () => {
  assert.equal(PARES.length, 7);
  const ids = PARES.flatMap((p) => p.gemeos);
  assert.equal(new Set(ids).size, 14);
  for (const id of ids) assert.match(id, /^[a-z0-9-]+$/);
  assert.equal(PARES.filter((p) => p.piloto).map((p) => p.par).join(), 'p0');
});

test('buscarGemeo devolve o irmão e recusa nomes errados', () => {
  assert.equal(buscarGemeo('p2', 'escudo').irmao, 'turbo');
  assert.throws(() => buscarGemeo('p2', 'moeda'), /escudo e turbo/);
  assert.throws(() => buscarPar('p9'), /desconhecido/);
});

test('proximoPar segue a ordem e termina em null', () => {
  assert.equal(proximoPar('p0'), 'p1');
  assert.equal(proximoPar('p6'), null);
});

test('a pasta de transcrições segue a regra do Claude Code', () => {
  assert.equal(pastaDeProjetoClaude('C:\\Users\\gabri\\Documents\\arena'), 'C--Users-gabri-Documents-arena');
});

test('a referência fica dentro da pasta da avaliação', () => {
  const c = caminhos('C:\\x\\arena');
  assert.equal(c.referencia, join(c.avaliacao, 'referencia'));
});

test('caminhos aceita uma raiz explícita', () => {
  const c = caminhos(join('x', 'repo'));
  assert.equal(c.diario, join('x', 'repo', 'dados', 'diario.csv'));
  assert.equal(c.modulos, join('x', 'repo', 'jogo', 'modulos'));
});
