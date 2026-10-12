import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COLUNAS_ESTIMATIVAS } from '../estimar.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { gravarCsv, lerCsv } from '../lib/csv.mjs';
import { PARES } from '../pares.mjs';
import { executarSorteio, sementeDasEstimativas, sortear } from '../sorteio.mjs';

const pastas = [];
function raizTemporaria() {
  const p = mkdtempSync(join(tmpdir(), 'tcc-sorteio-'));
  mkdirSync(join(p, 'dados'));
  pastas.push(p);
  return p;
}
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

const estimativasValidas = () => PARES.flatMap(({ par, gemeos }) => gemeos.map((gemeo) => ({ par, gemeo, otimista: 40, provavel: 60, pessimista: 90, esperado_sem_ia: '61.7', esperado_com_ia: 30 })));

test('mesma semente, mesmo sorteio', () => {
  assert.deepEqual(sortear(123), sortear(123));
});

test('em qualquer semente, P1 a P6 ficam 3 a 3 na ordem e nas alterações', () => {
  for (let semente = 1; semente <= 200; semente += 1) {
    const tabela = sortear(semente);
    const experimento = tabela.filter((l) => l.par !== 'p0');
    assert.equal(experimento.filter((l) => l.ordem === 'ia-primeiro').length, 3);
    assert.equal(experimento.filter((l) => l.alteracao_primeiro === l.gemeo_ia).length, 3);
    for (const l of tabela) {
      const par = PARES.find((p) => p.par === l.par);
      assert.ok(par.gemeos.includes(l.gemeo_ia));
      assert.notEqual(l.gemeo_ia, l.gemeo_sem_ia);
      assert.equal(l.primeiro, l.ordem === 'ia-primeiro' ? l.gemeo_ia : l.gemeo_sem_ia);
    }
  }
});

test('os dois gêmeos aparecem como "com IA" ao longo das sementes', () => {
  const vistos = new Set();
  for (let s = 1; s <= 50; s += 1) vistos.add(sortear(s)[1].gemeo_ia);
  assert.deepEqual([...vistos].sort(), ['patrulheiro', 'perseguidor']);
});

test('a semente vem da impressão digital das estimativas', () => {
  assert.equal(sementeDasEstimativas('a'), sementeDasEstimativas('a'));
  assert.notEqual(sementeDasEstimativas('a'), sementeDasEstimativas('b'));
});

test('executarSorteio valida, grava e não aceita refazer', () => {
  const c = caminhos(raizTemporaria());
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, estimativasValidas());
  const { semente, tabela } = executarSorteio({ c, relogio: () => new Date('2026-10-14T12:00:00Z') });
  assert.equal(tabela.length, 7);
  assert.equal(lerCsv(c.sorteio).length, 7);
  assert.match(readFileSync(c.sorteioSemente, 'utf8'), new RegExp(`semente=${semente}\\n`));
  assert.throws(() => executarSorteio({ c }), /não pode ser refeito/);
});

test('executarSorteio recusa estimativas incompletas ou desequilibradas', () => {
  const c = caminhos(raizTemporaria());
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, [{ par: 'p0', gemeo: 'moeda', esperado_sem_ia: '10' }]);
  assert.throws(() => executarSorteio({ c }), /falta a estimativa/);
  const c2 = caminhos(raizTemporaria());
  const desequilibradas = estimativasValidas().map((l) => (l.par === 'p2' && l.gemeo === 'turbo' ? { ...l, esperado_sem_ia: '100' } : l));
  gravarCsv(c2.estimativas, COLUNAS_ESTIMATIVAS, desequilibradas);
  assert.throws(() => executarSorteio({ c: c2 }), /p2/);
});
