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

const EXPERIMENTO = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];

test('em qualquer semente: piloto na posição 0 e 3 pares distintos de P1 a P6 nas posições 1 a 3', () => {
  for (let semente = 1; semente <= 200; semente += 1) {
    const tabela = sortear(semente);
    assert.deepEqual(tabela.map((l) => l.posicao), [0, 1, 2, 3]);
    assert.equal(tabela[0].par, 'p0');
    const sorteados = tabela.slice(1).map((l) => l.par);
    assert.equal(new Set(sorteados).size, 3);
    for (const par of sorteados) assert.ok(EXPERIMENTO.includes(par), par);
  }
});

test('em qualquer semente, os 3 pares nunca começam todos pela mesma condição, nem as alterações', () => {
  for (let semente = 1; semente <= 200; semente += 1) {
    const experimento = sortear(semente).slice(1);
    const comecamPelaIa = experimento.filter((l) => l.ordem === 'ia-primeiro').length;
    const alteracoesPelaIa = experimento.filter((l) => l.alteracao_primeiro === l.gemeo_ia).length;
    assert.ok([1, 2].includes(comecamPelaIa), `semente ${semente}: ${comecamPelaIa} começam pela IA`);
    assert.ok([1, 2].includes(alteracoesPelaIa), `semente ${semente}: ${alteracoesPelaIa} alterações começam pela IA`);
    for (const l of experimento) {
      const par = PARES.find((p) => p.par === l.par);
      assert.ok(par.gemeos.includes(l.gemeo_ia));
      assert.ok(par.gemeos.includes(l.gemeo_sem_ia));
      assert.notEqual(l.gemeo_ia, l.gemeo_sem_ia);
      assert.equal(l.primeiro, l.ordem === 'ia-primeiro' ? l.gemeo_ia : l.gemeo_sem_ia);
      assert.ok([l.gemeo_ia, l.gemeo_sem_ia].includes(l.alteracao_primeiro));
    }
  }
});

test('o piloto só tem o gêmeo com IA e não tem alteração', () => {
  for (let semente = 1; semente <= 50; semente += 1) {
    const [piloto] = sortear(semente);
    assert.equal(piloto.ordem, 'so-ia');
    assert.equal(piloto.primeiro, piloto.gemeo_ia);
    assert.equal(piloto.alteracao_primeiro, '');
  }
});

test('ao longo das sementes, todo par aparece em toda posição, a divisão 2 a 1 vai para os dois lados e os gêmeos se alternam na IA', () => {
  const porPosicao = [new Set(), new Set(), new Set()];
  const divisoes = new Set();
  const pilotoIa = new Set();
  const p1Ia = new Set();
  for (let semente = 1; semente <= 200; semente += 1) {
    const tabela = sortear(semente);
    tabela.slice(1).forEach((l, i) => porPosicao[i].add(l.par));
    divisoes.add(tabela.slice(1).filter((l) => l.ordem === 'ia-primeiro').length);
    pilotoIa.add(tabela[0].gemeo_ia);
    const p1 = tabela.find((l) => l.par === 'p1');
    if (p1) p1Ia.add(p1.gemeo_ia);
  }
  for (const vistos of porPosicao) assert.deepEqual([...vistos].sort(), EXPERIMENTO);
  assert.deepEqual([...divisoes].sort(), [1, 2]);
  assert.deepEqual([...pilotoIa].sort(), ['coracao', 'moeda']);
  assert.deepEqual([...p1Ia].sort(), ['patrulheiro', 'perseguidor']);
});

test('a semente vem da impressão digital das estimativas', () => {
  assert.equal(sementeDasEstimativas('a'), sementeDasEstimativas('a'));
  assert.notEqual(sementeDasEstimativas('a'), sementeDasEstimativas('b'));
});

test('executarSorteio valida, grava e não aceita refazer', () => {
  const c = caminhos(raizTemporaria());
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, estimativasValidas());
  const { semente, tabela } = executarSorteio({ c, relogio: () => new Date('2026-10-14T12:00:00Z') });
  assert.equal(tabela.length, 4);
  assert.deepEqual(lerCsv(c.sorteio).map((l) => l.posicao), ['0', '1', '2', '3']);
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
