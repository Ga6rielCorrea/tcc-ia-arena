import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLUNAS_PARES, compararPar, faixa, mediana, resumirPares } from '../lib/analise-pares.mjs';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('mediana e faixa usam só valores finitos', () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([4, 1, 3, 2]), 2.5);
  assert.equal(mediana([Number.NaN, 1]), 1);
  assert.ok(Number.isNaN(mediana([])));
  assert.deepEqual(faixa([0.5, 1.2, 0.8, Number.NaN, undefined]), { n: 3, mediana: 0.8, minimo: 0.5, maximo: 1.2 });
});

const SORTEIO = { posicao: '2', par: 'p2', gemeo_ia: 'escudo', gemeo_sem_ia: 'turbo', ordem: 'ia-depois' };
const TAREFAS = [
  { par: 'p2', gemeo: 'escudo', tipo: 'tarefa', t_min: 40, minimo: false, estimativa_sem_ia_min: 60, estimativa_com_ia_min: 30, percebido_min: 35, parcela_correcao: 0.25 },
  { par: 'p2', gemeo: 'turbo', tipo: 'tarefa', t_min: 50, minimo: false, estimativa_sem_ia_min: 50, estimativa_com_ia_min: 25, percebido_min: 60, parcela_correcao: 0.1 },
  { par: 'p2', gemeo: 'escudo', tipo: 'alteracao', t_min: 20, minimo: false, linhas_modificadas: 12, regressoes: 1 },
  { par: 'p2', gemeo: 'turbo', tipo: 'alteracao', t_min: 15, minimo: false, linhas_modificadas: 8, regressoes: 0 },
  { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', t_min: 99, minimo: true },
];

test('compararPar calcula razão, ganhos e as medidas dos dois gêmeos', () => {
  const p = compararPar(SORTEIO, TAREFAS, { maisRapido: 'turbo', percentual: 20 });
  assert.deepEqual(Object.keys(p), COLUNAS_PARES);
  assert.equal(p.posicao, 2);
  assert.equal(p.par, 'p2');
  assert.equal(p.ordem, 'ia-depois');
  assert.equal(p.incompleto, false);
  assert.equal(p.t_ia_min, 40);
  assert.equal(p.t_sem_ia_min, 50);
  perto(p.razao, 0.8);
  perto(p.ganho, 0.2);
  perto(p.razao_ajustada, 2 / 3);
  perto(p.ganho_ajustado, 1 / 3);
  perto(p.ganho_esperado, 0.5);
  perto(p.ganho_percebido_par, -0.2);
  perto(p.ganho_percebido_tempos, 1 - 35 / 60);
  assert.equal(p.parcela_correcao_ia, 0.25);
  assert.equal(p.parcela_correcao_sem_ia, 0.1);
  assert.equal(p.alteracao_t_min_ia, 20);
  assert.equal(p.alteracao_linhas_sem_ia, 8);
  assert.equal(p.regressoes_ia, 1);
  assert.equal(p.minimo_ia, false);
  assert.equal(compararPar(SORTEIO, TAREFAS, { maisRapido: 'escudo', percentual: 30 }).ganho_percebido_par, 0.3);
  assert.ok(Number.isNaN(compararPar(SORTEIO, TAREFAS, null).ganho_percebido_par));
});

test('gêmeo pelo limite deixa o par incompleto, e gêmeo sem dado deixa a razão vazia', () => {
  const comLimite = TAREFAS.map((t) => (t.gemeo === 'turbo' && t.tipo === 'tarefa' ? { ...t, t_min: 120, minimo: true } : t));
  assert.equal(compararPar(SORTEIO, comLimite, null).incompleto, true);
  const p = compararPar(SORTEIO, TAREFAS.filter((t) => t.gemeo !== 'turbo'), null);
  assert.ok(Number.isNaN(p.t_sem_ia_min) && Number.isNaN(p.razao) && Number.isNaN(p.ganho_percebido_tempos));
  assert.equal(p.incompleto, false);
  assert.equal(p.alteracao_t_min_sem_ia, undefined);
});

test('resumirPares: faixa, sem os incompletos, por ordem e direção das hipóteses', () => {
  const par = (razao, ordem, incompleto, tIa, tSem) => ({
    razao,
    razao_ajustada: razao,
    ordem,
    incompleto,
    t_ia_min: tIa,
    t_sem_ia_min: tSem,
    parcela_correcao_ia: 0.3,
    parcela_correcao_sem_ia: 0.1,
    cc_media_ia: 2,
    cc_media_sem_ia: 3,
    duplicacao_pct_ia: 0,
    duplicacao_pct_sem_ia: 0,
    alteracao_t_min_ia: 10,
    alteracao_t_min_sem_ia: Number.NaN,
  });
  const r = resumirPares([par(0.5, 'ia-primeiro', false, 30, 60), par(0.8, 'ia-depois', false, 40, 50), par(1.2, 'ia-primeiro', true, 60, 50)]);
  assert.deepEqual(r.razao, { n: 3, mediana: 0.8, minimo: 0.5, maximo: 1.2 });
  assert.equal(r.razaoSemIncompletos.n, 2);
  perto(r.razaoSemIncompletos.mediana, 0.65);
  assert.deepEqual(r.razaoAjustada, r.razao);
  assert.equal(r.ordem['ia-primeiro'].n, 2);
  perto(r.ordem['ia-primeiro'].mediana, 0.85);
  assert.deepEqual(r.ordem['ia-depois'], { n: 1, mediana: 0.8, minimo: 0.8, maximo: 0.8 });
  assert.deepEqual(r.h1, { aFavor: 2, total: 3 });
  assert.deepEqual(r.h2, { aFavor: 3, total: 3 });
  assert.deepEqual(r.h3, { complexidade: { aFavor: 0, total: 3 }, duplicacao: { aFavor: 0, total: 3 }, alteracao: { aFavor: 0, total: 0 } });
});

test('as direções das hipóteses também saem sem os pares incompletos', () => {
  const par = (incompleto, tIa, tSem, alteracaoMinimo = false) => ({
    razao: tIa / tSem,
    ordem: 'ia-primeiro',
    incompleto,
    t_ia_min: tIa,
    t_sem_ia_min: tSem,
    parcela_correcao_ia: 0.3,
    parcela_correcao_sem_ia: 0.1,
    cc_media_ia: 2,
    cc_media_sem_ia: 3,
    duplicacao_pct_ia: 1,
    duplicacao_pct_sem_ia: 0,
    alteracao_t_min_ia: 45,
    alteracao_t_min_sem_ia: 12,
    alteracao_minimo_ia: alteracaoMinimo,
    alteracao_minimo_sem_ia: false,
  });
  const r = resumirPares([par(false, 30, 60), par(false, 40, 50, true), par(true, 120, 50)]);
  assert.deepEqual(r.h1, { aFavor: 2, total: 3 });
  assert.deepEqual(r.h3.alteracao, { aFavor: 3, total: 3 });
  assert.deepEqual(r.semIncompletos.h1, { aFavor: 2, total: 2 });
  assert.deepEqual(r.semIncompletos.h2, { aFavor: 2, total: 2 });
  assert.deepEqual(r.semIncompletos.h3, { complexidade: { aFavor: 0, total: 2 }, duplicacao: { aFavor: 2, total: 2 }, alteracao: { aFavor: 1, total: 1 } });
});
