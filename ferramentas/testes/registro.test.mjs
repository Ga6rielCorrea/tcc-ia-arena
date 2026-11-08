import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { commitarPendencias, registrarEventoIa } from '../lib/commits.mjs';
import { gravarCsv, lerCsv } from '../lib/csv.mjs';
import { apagarEstado, lerEstado } from '../lib/estado.mjs';
import { criarEtiqueta, existeRef, git, ramoAtual } from '../lib/git.mjs';
import { entregar, iniciarAlteracao, iniciarTarefa, pausar, registrarEvento, situacao, voltar } from '../lib/tarefa.mjs';
import { executarComando } from '../registro.mjs';
import { COLUNAS_SORTEIO } from '../sorteio.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const repos = [];
after(() => repos.forEach(apagarRepo));
const T = (minuto) => `2026-10-20T10:${String(minuto).padStart(2, '0')}:00.000Z`;

function prepararRepo({ gemeoIa = 'patrulheiro', primeiro = 'perseguidor' } = {}) {
  const raiz = criarRepoTemporario();
  repos.push(raiz);
  const c = caminhos(raiz);
  const gemeoSemIa = gemeoIa === 'patrulheiro' ? 'perseguidor' : 'patrulheiro';
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, [
    { posicao: 0, par: 'p0', gemeo_ia: 'moeda', gemeo_sem_ia: 'coracao', ordem: 'so-ia', primeiro: 'moeda', alteracao_primeiro: '' },
    { posicao: 1, par: 'p1', gemeo_ia: gemeoIa, gemeo_sem_ia: gemeoSemIa, ordem: primeiro === gemeoIa ? 'ia-primeiro' : 'ia-depois', primeiro, alteracao_primeiro: primeiro },
  ]);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'sorteio']);
  criarEtiqueta(raiz, 'inicio-p0');
  criarEtiqueta(raiz, 'inicio-p1');
  return c;
}

test('sem o sorteio, nenhuma tarefa começa', () => {
  const c = prepararRepo();
  rmSync(c.sorteio);
  assert.throws(() => iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) }), /o sorteio ainda não foi feito/);
});

test('par que não foi sorteado é recusado', () => {
  const c = prepararRepo();
  assert.throws(() => iniciarTarefa(c, { par: 'p2', gemeo: 'escudo', ts: T(0) }), /o par p2 não foi sorteado; os pares do experimento são p0, p1/);
  assert.equal(lerEstado(c.estado), null);
});

test('no piloto, o gêmeo sem IA é recusado e o gêmeo com IA começa', () => {
  const c = prepararRepo();
  assert.throws(() => iniciarTarefa(c, { par: 'p0', gemeo: 'coracao', ts: T(0) }), /no piloto só o gêmeo com IA \(moeda\) é feito/);
  assert.equal(existeRef(c.raiz, 'p0-coracao'), false);
  const estado = iniciarTarefa(c, { par: 'p0', gemeo: 'moeda', ts: T(1) });
  assert.equal(estado.condicao, 'ia');
  assert.equal(ramoAtual(c.raiz), 'p0-moeda');
});

test('o piloto não tem tarefa de alteração', () => {
  const c = prepararRepo();
  assert.throws(() => iniciarAlteracao(c, { par: 'p0', gemeo: 'moeda', ts: T(0) }), /o piloto não tem tarefa de alteração/);
});

test('inicio respeita a ordem sorteada', () => {
  const c = prepararRepo();
  assert.throws(() => iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: T(0) }), /começa por perseguidor/);
});

test('inicio cria o ramo a partir da etiqueta e grava estado e diário', () => {
  const c = prepararRepo();
  const estado = iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0), ambiente: '{}' });
  assert.equal(estado.condicao, 'sem-ia');
  assert.equal(ramoAtual(c.raiz), 'p1-perseguidor');
  assert.equal(lerEstado(c.estado).ramo, 'p1-perseguidor');
  const diario = lerCsv(c.diario);
  assert.equal(diario.length, 1);
  assert.equal(diario[0].evento, 'inicio');
});

test('não começa duas tarefas ao mesmo tempo', () => {
  const c = prepararRepo();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) });
  assert.throws(() => iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(1) }), /em andamento/);
});

test('recusa começar com trabalho não commitado em jogo/', () => {
  const c = prepararRepo();
  writeFileSync(join(c.modulos, 'sobra.js'), 'export const x = 1;\n');
  assert.throws(() => iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) }), /não commitadas/);
  assert.equal(existeRef(c.raiz, 'p1-perseguidor'), false);
  assert.equal(lerEstado(c.estado), null);
});

test('pausa e volta; entrega recusa tarefa pausada', () => {
  const c = prepararRepo();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) });
  pausar(c, { ts: T(5) });
  assert.throws(() => pausar(c, { ts: T(6) }), /já está pausada/);
  assert.throws(() => entregar(c, { ts: T(7) }), /pausada/);
  voltar(c, { ts: T(8) });
  assert.throws(() => voltar(c, { ts: T(9) }), /não está pausada/);
  entregar(c, { ts: T(10) });
  assert.equal(lerEstado(c.estado).entregue, true);
  assert.deepEqual(lerCsv(c.diario).map((e) => e.evento), ['inicio', 'pausa', 'volta', 'entrega']);
});

test('entrega commita o trabalho pendente em jogo/', () => {
  const c = prepararRepo();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) });
  writeFileSync(join(c.modulos, 'perseguidor.js'), 'export function instalar() {}\n');
  entregar(c, { ts: T(30) });
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s|%an']), 'entrega p1-perseguidor|Teste');
  assert.match(lerCsv(c.diario).at(-1).commit, /^[0-9a-f]{40}$/);
});

test('com IA, pendência depois de prompt sem resposta vira ia-interrompida; o resto é manual', () => {
  const c = prepararRepo({ gemeoIa: 'patrulheiro', primeiro: 'patrulheiro' });
  const estado = iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: T(0) });
  assert.equal(estado.condicao, 'ia');
  registrarEventoIa(c, estado, { ts: T(1), evento: 'prompt', n: 1 });
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export const parcial = 1;\n');
  entregar(c, { ts: T(20) });
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s|%an']), 'ia-interrompida: entrega p1-patrulheiro|claude-code');
  assert.deepEqual(lerCsv(c.eventosIa).map((e) => e.evento), ['prompt', 'interrompida']);
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export const ajustado = 2;\n');
  const { origem } = commitarPendencias(c, lerEstado(c.estado), 'avaliacao rodada 1', { ts: T(21) });
  assert.equal(origem, 'manual');
  assert.equal(git(c.raiz, ['log', '-1', '--format=%s|%an']), 'manual: avaliacao rodada 1 p1-patrulheiro|Teste');
});

test('o segundo gêmeo só começa depois que o primeiro foi encerrado', () => {
  const c = prepararRepo();
  const estado = iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) });
  registrarEvento(c, estado, 'fim', { ts: T(50) });
  apagarEstado(c.estado);
  const segundo = iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: T(55) });
  assert.equal(segundo.condicao, 'ia');
  assert.equal(ramoAtual(c.raiz), 'p1-patrulheiro');
  assert.throws(() => iniciarTarefa(caminhos(c.raiz), { par: 'p1', gemeo: 'perseguidor', ts: T(56) }), /em andamento/);
});

test('a situação nunca mostra tempo', () => {
  const c = prepararRepo();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: T(0) });
  const texto = situacao(c);
  assert.match(texto, /SEM IA/);
  assert.doesNotMatch(texto, /\d+\s*(min|h|s)\b|\d{1,2}:\d{2}/);
});

test('comando desconhecido explica os comandos válidos', async () => {
  const c = prepararRepo();
  await assert.rejects(executarComando(c, 'voar', []), /comando desconhecido: voar/);
});
