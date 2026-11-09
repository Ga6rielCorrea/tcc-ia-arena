import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { analisar, COLUNAS_TAREFAS, verificar } from '../analisar.mjs';
import { COLUNAS_ESTIMATIVAS } from '../estimar.mjs';
import { COLUNAS_INTERACAO } from '../interacao.mjs';
import { COLUNAS_PARES } from '../lib/analise-pares.mjs';
import { registrarEventoIa } from '../lib/commits.mjs';
import { anexarCsv, gravarCsv } from '../lib/csv.mjs';
import { gravarEstado, lerEstado } from '../lib/estado.mjs';
import { avaliar } from '../avaliar.mjs';
import { criarPerguntador } from '../lib/pergunta.mjs';
import { encerrarTarefa, entregar, iniciarTarefa, registrarDefeito } from '../lib/tarefa.mjs';
import { escreverModulo, executarTarefa, prepararExperimento } from './apoio/experimento-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
function experimento() {
  const { c, limpar } = prepararExperimento();
  limpezas.push(limpar);
  return c;
}

test('analisar junta as tarefas e os pares; sem --parcial recusa o experimento incompleto', async () => {
  const c = experimento();
  gravarCsv(c.estimativas, COLUNAS_ESTIMATIVAS, [
    { par: 'p1', gemeo: 'patrulheiro', otimista: 40, provavel: 60, pessimista: 80, esperado_sem_ia: '60.0', esperado_com_ia: 30 },
    { par: 'p1', gemeo: 'perseguidor', otimista: 30, provavel: 50, pessimista: 70, esperado_sem_ia: '50.0', esperado_com_ia: 25 },
  ]);
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['50'] });
  await executarTarefa(c, {
    gemeo: 'patrulheiro',
    respostas: ['30', 'patrulheiro', '20'],
    inicio: '2026-10-21T10:00:00.000Z',
    antesDaEntrega: (cc) => {
      const estado = lerEstado(cc.estado);
      registrarEventoIa(cc, estado, { ts: '2026-10-21T10:01:00.000Z', evento: 'prompt', n: 1 });
      registrarEventoIa(cc, estado, { ts: '2026-10-21T10:05:00.000Z', evento: 'resposta', n: 1 });
    },
  });
  registrarDefeito(c, { par: 'p1', gemeo: 'patrulheiro', origem: 'integracao', descricao: 'some ao integrar', ts: '2026-10-22T10:00:00.000Z' });
  for (const [criterio, resultado] of [['C2', 'sim'], ['C4', 'nao']]) {
    anexarCsv(c.interacao, COLUNAS_INTERACAO, { ts: '2026-11-25T10:00:00.000Z', avaliador: 'autor', par: 'p1', gemeo: 'patrulheiro', condicao: 'ia', versao: 'x', criterio, resultado, evidencia: 'e' });
  }
  assert.throws(() => analisar(c), /ainda não terminou/);
  const r = analisar(c, { parcial: true });
  assert.ok(r.pendencias.includes('p1 patrulheiro: alteração não encerrada'));
  assert.ok(r.pendencias.includes('p1 perseguidor: avaliação de interação não feita'));
  assert.ok(r.pendencias.includes('p4 recordes: tarefa não encerrada'));
  assert.ok(!r.pendencias.some((p) => p.startsWith('p0')));
  const ia = r.tarefas.find((t) => t.gemeo === 'patrulheiro' && t.tipo === 'tarefa');
  assert.equal(ia.condicao, 'ia');
  assert.equal(ia.posicao, 1);
  assert.equal(ia.encerramento, 'fim');
  perto(ia.t_min, 45);
  perto(ia.te_min, 40);
  perto(ia.tc_min, 5);
  perto(ia.espera_min, 4);
  perto(ia.espera_entrega_min, 4);
  perto(ia.humano_min, 41);
  assert.equal(ia.prompts, 1);
  assert.equal(ia.percebido_min, 30);
  assert.equal(ia.estimativa_sem_ia_min, 60);
  assert.equal(ia.defeitos, 1);
  assert.equal(ia.interacao_nota, 0.5);
  assert.equal(ia.l_ia, 0);
  assert.equal(ia.acerto_entrega, 1);
  const sem = r.tarefas.find((t) => t.gemeo === 'perseguidor' && t.tipo === 'tarefa');
  assert.equal(sem.condicao, 'sem-ia');
  assert.equal(sem.espera_min, undefined);
  const p1 = r.pares.find((p) => p.par === 'p1');
  perto(p1.razao, 1);
  perto(p1.ganho_esperado, 0.5);
  perto(p1.ganho_percebido_par, 0.2);
  perto(p1.ganho_percebido_tempos, 0.4);
  perto(p1.razao_ajustada, 45 / 60 / (45 / 50));
  assert.deepEqual(r.pares.map((p) => p.par), ['p1', 'p4']);
  const naoFeita = r.tarefas.find((t) => t.par === 'p4' && t.gemeo === 'recordes' && t.tipo === 'tarefa');
  assert.deepEqual(naoFeita, { par: 'p4', posicao: 2, gemeo: 'recordes', tipo: 'tarefa', condicao: 'ia', encerramento: 'aberta', minimo: false });
  assert.ok(Number.isNaN(r.pares[1].razao));
  assert.ok(r.tarefas.some((t) => t.par === 'p0' && t.gemeo === 'moeda'));
  assert.ok(!r.tarefas.some((t) => t.par === 'p0' && t.gemeo === 'coracao'));
  assert.equal(readFileSync(join(c.dados, 'analise', 'tarefas.csv'), 'utf8').split('\n')[0], COLUNAS_TAREFAS.join(','));
  assert.equal(readFileSync(join(c.dados, 'analise', 'pares.csv'), 'utf8').split('\n')[0], COLUNAS_PARES.join(','));
  const resumo = readFileSync(join(c.dados, 'analise', 'resumo.md'), 'utf8');
  assert.ok(resumo.startsWith('# Resultados do experimento'));
  assert.ok(resumo.includes('PARCIAL') && resumo.includes('- p4 recordes: tarefa não encerrada'));
  assert.ok(resumo.includes('| p1 | 1 | IA depois | 45,0 | 45,0 | 1,00 | 0,0% |'));
});

test('tarefa com IA encerrada pelo limite: tempos e espera param no limite, e o par fica incompleto', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['50'] });
  const em = (minutos) => new Date(Date.parse('2026-10-21T10:00:00.000Z') + minutos * 60_000).toISOString();
  const silencio = { write() {} };
  iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: em(0) });
  escreverModulo(c, 'patrulheiro');
  entregar(c, { ts: em(110) });
  const estado = lerEstado(c.estado);
  registrarEventoIa(c, estado, { ts: em(115), evento: 'prompt', n: 1 });
  registrarEventoIa(c, estado, { ts: em(128), evento: 'resposta', n: 1 });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date(em(129)), saida: silencio });
  await encerrarTarefa(c, { ts: em(130), perguntador: criarPerguntador(['60', 'patrulheiro', '10']), motivo: 'limite', medir: async () => {}, saida: silencio });
  const r = analisar(c, { parcial: true });
  const ia = r.tarefas.find((t) => t.gemeo === 'patrulheiro' && t.tipo === 'tarefa');
  assert.equal(ia.encerramento, 'limite');
  assert.equal(ia.minimo, true);
  perto(ia.t_min, 120);
  perto(ia.te_min, 110);
  perto(ia.tc_min, 10);
  perto(ia.espera_min, 5);
  perto(ia.espera_correcao_min, 5);
  perto(ia.humano_min, 115);
  assert.equal(r.pares[0].incompleto, true);
  const resumo = readFileSync(join(c.dados, 'analise', 'resumo.md'), 'utf8');
  assert.ok(resumo.includes('| p1 | 1 | IA depois | ≥120,0 | 45,0 |'));
  assert.ok(resumo.includes('sem os pares incompletos: 0 de 0 pares'));
});

test('analisar recusa rodar com tarefa em andamento ou sem sorteio', () => {
  const c = experimento();
  gravarEstado(c.estado, { par: 'p1', gemeo: 'perseguidor', tipo: 'tarefa' });
  assert.throws(() => analisar(c, { parcial: true }), /tarefa em andamento/);
  rmSync(c.estado);
  rmSync(c.sorteio);
  assert.throws(() => analisar(c, { parcial: true }), /sorteio ainda não foi feito/);
});

test('verificar aponta versão, modelo, sessões na tarefa sem IA, erros e ambiente diferentes', () => {
  const ambiente = (node) => JSON.stringify({ node, git: 'git version 2.50', sistema: 'Windows_NT 10' });
  const dados = {
    referenciaClaude: '2.1.319 (Claude Code)',
    eventosIa: [
      { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', evento: 'sessao', detalhe: '2.1.319 (Claude Code)' },
      { par: 'p2', gemeo: 'escudo', tipo: 'tarefa', evento: 'sessao', detalhe: '2.1.320 (Claude Code)' },
    ],
    diario: [
      { par: 'p1', gemeo: 'perseguidor', tipo: 'tarefa', evento: 'inicio', detalhe: ambiente('v22.1.0') },
      { par: 'p1', gemeo: 'perseguidor', tipo: 'tarefa', evento: 'auditoria-sem-ia', valor: '1', detalhe: 'x.jsonl' },
      { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', evento: 'inicio', detalhe: ambiente('v22.2.0') },
      { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', evento: 'erro-ganchos', valor: '2' },
    ],
  };
  const tarefas = [{ par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', modelos: 'claude-haiku-5-5 claude-opus-5-5', respostas_sem_mensagem: 1, subagentes: 2 }];
  const avisos = verificar(dados, tarefas);
  for (const trecho of ['2.1.320', 'claude-haiku-5-5', 'p1 perseguidor', 'ganchos', 'Node.js', 'sem mensagem', 'Subagentes']) {
    assert.ok(avisos.some((a) => a.includes(trecho)), trecho);
  }
  const limpo = { referenciaClaude: '2.1.319 (Claude Code)', eventosIa: [dados.eventosIa[0]], diario: [dados.diario[0]] };
  assert.deepEqual(verificar(limpo, [{ par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', modelos: 'claude-opus-5-5', respostas_sem_mensagem: 0, subagentes: 0 }]), []);
});
