import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumirPares } from '../lib/analise-pares.mjs';
import { minutosBr, montarRelatorio, numeroBr, percentualBr } from '../lib/relatorio.mjs';

test('formatadores em português', () => {
  assert.equal(numeroBr(1.25, 2), '1,25');
  assert.equal(numeroBr(Number.NaN), '—');
  assert.equal(numeroBr(undefined), '—');
  assert.equal(percentualBr(0.35), '35,0%');
  assert.equal(percentualBr(-0.2), '-20,0%');
  assert.equal(percentualBr(Number.NaN), '—');
  assert.equal(minutosBr(120, true), '≥120,0');
  assert.equal(minutosBr(45.5, false), '45,5');
  assert.equal(minutosBr(Number.NaN, true), '—');
});

const par = (dados) => ({ ordem: 'ia-primeiro', incompleto: false, minimo_ia: false, minimo_sem_ia: false, ...dados });
const PARES = [
  par({ posicao: 1, par: 'p1', gemeo_ia: 'patrulheiro', gemeo_sem_ia: 'perseguidor', t_ia_min: 30, t_sem_ia_min: 60, razao: 0.5, ganho: 0.5, razao_ajustada: 0.6, ganho_ajustado: 0.4 }),
  par({ posicao: 2, par: 'p4', ordem: 'ia-depois', gemeo_ia: 'recordes', gemeo_sem_ia: 'configuracoes', t_ia_min: 96, t_sem_ia_min: 120, minimo_sem_ia: true, incompleto: true, razao: 0.8, ganho: 0.2, razao_ajustada: 0.9, ganho_ajustado: 0.1 }),
];
const BASE = { geradoEm: '2026-11-30T12:00:00.000Z', tarefas: [], pares: PARES, resumo: resumirPares(PARES), verificacoes: [], concordancia: null };

test('relatório com a tabela de tempo, a mediana, as verificações e o aviso de parcial', () => {
  const texto = montarRelatorio({ ...BASE, parcial: false, pendencias: [] });
  assert.ok(texto.startsWith('# Resultados do experimento'));
  assert.ok(texto.includes('| Par | Posição | Ordem | Com IA (min) | Sem IA (min) | R | Ganho | Ganho ajustado |'));
  assert.ok(texto.includes('| p1 | 1 | IA primeiro | 30,0 | 60,0 | 0,50 | 50,0% | 40,0% |'));
  assert.ok(texto.includes('| p4 | 2 | IA depois | 96,0 | ≥120,0 | 0,80 | 20,0% | 10,0% |'));
  assert.ok(texto.includes('Mediana de R: 0,65 (mín. 0,50; máx. 0,80)'));
  assert.ok(texto.includes('| Par | Posição | Ordem | Com IA (min) | Sem IA (min) | R | Ganho | Ganho ajustado | Limite |'));
  assert.ok(texto.includes('| p1 | 1 | IA primeiro | 30,0 | 60,0 | 0,50 | 50,0% | 40,0% | não |'));
  assert.ok(texto.includes('| p4 | 2 | IA depois | 96,0 | ≥120,0 | 0,80 | 20,0% | 10,0% | sim |'));
  assert.ok(texto.includes('H1, tempo com IA menor que sem IA: 2 de 2 pares; sem os pares incompletos: 1 de 1 par.'));
  assert.ok(texto.includes('Nenhum problema encontrado.'));
  assert.ok(!texto.includes('PARCIAL'));
  for (const secao of ['## Tempo (Q1 e H1)', '## Composição do tempo com IA', '## Retrabalho (Q2 e H2)', '## Qualidade (Q3 e H3)', '## Expectativa, percepção e medição', '## Uso da IA', '## Efeito de ordem', '## Verificações', '## Definições']) {
    assert.ok(texto.includes(secao), secao);
  }
  const parcial = montarRelatorio({ ...BASE, parcial: true, pendencias: ['p4 recordes: alteração não encerrada'], verificacoes: ['Erros dos ganchos do Claude Code em p1 patrulheiro: 2.'] });
  assert.ok(parcial.includes('PARCIAL'));
  assert.ok(parcial.includes('- p4 recordes: alteração não encerrada'));
  assert.ok(parcial.includes('- Erros dos ganchos do Claude Code em p1 patrulheiro: 2.'));
  assert.ok(!parcial.includes('Nenhum problema encontrado.'));
});
