import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { avaliar } from '../avaliar.mjs';
import { registrarEventoIa } from '../lib/commits.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { gravarEstado, lerEstado } from '../lib/estado.mjs';
import { criarEtiqueta, ramoAtual } from '../lib/git.mjs';
import { criarPerguntador } from '../lib/pergunta.mjs';
import { encerrarTarefa, entregar, iniciarAlteracao, iniciarTarefa, limiteAtingido, pausar, registrarDefeito, registrarEvento, vigiar } from '../lib/tarefa.mjs';
import { escreverModulo, executarTarefa, prepararExperimento } from './apoio/experimento-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const silencio = { write() {} };
function experimento(opcoes) {
  const e = prepararExperimento(opcoes);
  limpezas.push(e.limpar);
  return e.c;
}

test('fim exige entrega, rodada aprovada e nada pendente; recusa tarefa pausada', async () => {
  const c = experimento();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  await assert.rejects(encerrarTarefa(c, { ts: '2026-10-20T10:10:00.000Z', perguntador: criarPerguntador([]), saida: silencio }), /entrega/);
  escreverModulo(c, 'perseguidor', 'export const semInstalar = 1;\n');
  entregar(c, { ts: '2026-10-20T10:20:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-20T10:21:00.000Z'), saida: silencio });
  await assert.rejects(encerrarTarefa(c, { ts: '2026-10-20T10:22:00.000Z', perguntador: criarPerguntador([]), saida: silencio }), /última rodada/);
  escreverModulo(c, 'perseguidor');
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-20T10:25:00.000Z'), saida: silencio });
  writeFileSync(join(c.modulos, 'perseguidor.js'), 'export function instalar() { return 1; }\n');
  await assert.rejects(encerrarTarefa(c, { ts: '2026-10-20T10:26:00.000Z', perguntador: criarPerguntador([]), saida: silencio }), /depois da última avaliação/);
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-20T10:27:00.000Z'), saida: silencio });
  pausar(c, { ts: '2026-10-20T10:28:00.000Z' });
  await assert.rejects(encerrarTarefa(c, { ts: '2026-10-20T10:29:00.000Z', perguntador: criarPerguntador([]), saida: silencio }), /pausada/);
});

test('fim sem IA: percepção, auditoria de sessões, métricas, estado apagado e cópia de segurança', async () => {
  const c = experimento();
  const medidos = [];
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'], medir: async (_c, estado) => medidos.push(estado.gemeo) });
  const eventos = lerCsv(c.diario).map((e) => e.evento);
  assert.deepEqual(eventos, ['inicio', 'entrega', 'avaliacao', 'fim', 'percepcao-tempo', 'auditoria-sem-ia']);
  assert.equal(lerCsv(c.diario).find((e) => e.evento === 'percepcao-tempo').valor, '45');
  assert.equal(lerCsv(c.diario).find((e) => e.evento === 'auditoria-sem-ia').valor, '0');
  assert.deepEqual(medidos, ['perseguidor']);
  assert.equal(lerEstado(c.estado), null);
  const copias = readdirSync(c.backup);
  assert.equal(copias.length, 1);
  assert.ok(existsSync(join(c.backup, copias[0], 'diario.csv')));
});

test('ao fechar o segundo gêmeo, com IA: transcrição copiada, resumo e percepção do par', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'] });
  const transcricao = join(c.transcricoesClaude, 'sessao-a.jsonl');
  writeFileSync(transcricao, `${JSON.stringify({ type: 'assistant', message: { id: 'm1', model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 3 } } })}\n`);
  iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-21T10:00:00.000Z' });
  registrarEventoIa(c, lerEstado(c.estado), { ts: '2026-10-21T10:01:00.000Z', evento: 'prompt', n: 1, transcricao });
  registrarEventoIa(c, lerEstado(c.estado), { ts: '2026-10-21T10:05:00.000Z', evento: 'resposta', n: 1, transcricao });
  escreverModulo(c, 'patrulheiro');
  entregar(c, { ts: '2026-10-21T10:30:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-21T10:31:00.000Z'), saida: silencio });
  await encerrarTarefa(c, { ts: '2026-10-21T10:35:00.000Z', perguntador: criarPerguntador(['30', 'patrulheiro', '20']), medir: async () => {}, saida: silencio });
  const par = lerCsv(c.diario).find((e) => e.evento === 'percepcao-par');
  assert.equal(par.valor, '20');
  assert.equal(par.detalhe, 'mais_rapido=patrulheiro');
  assert.ok(existsSync(join(c.transcricoes, 'p1-patrulheiro', 'sessao-a.jsonl')));
  const resumo = lerCsv(c.resumoIa)[0];
  assert.equal(resumo.prompts, '1');
  assert.equal(resumo.tokens_saida, '3');
});

test('limite encerra como não concluída, mesmo com a bateria falhando', async () => {
  const c = experimento();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  escreverModulo(c, 'perseguidor', 'export const incompleto = 1;\n');
  entregar(c, { ts: '2026-10-20T12:00:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-20T12:00:30.000Z'), saida: silencio });
  await encerrarTarefa(c, { ts: '2026-10-20T12:01:00.000Z', perguntador: criarPerguntador(['100']), motivo: 'limite', medir: async () => {}, saida: silencio });
  assert.ok(lerCsv(c.diario).some((e) => e.evento === 'limite'));
  assert.equal(lerEstado(c.estado), null);
});

test('limiteAtingido e vigiar avisam uma vez, ignorando o tempo pausado', async () => {
  const c = experimento();
  const estado = iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  pausar(c, { ts: '2026-10-20T11:00:00.000Z' });
  assert.equal(limiteAtingido(c, estado, '2026-10-20T13:00:00.000Z'), false);
  registrarEvento(c, estado, 'volta', { ts: '2026-10-20T13:00:00.000Z' });
  gravarEstado(c.estado, { ...lerEstado(c.estado), pausado: false });
  assert.equal(limiteAtingido(c, estado, '2026-10-20T13:59:00.000Z'), false);
  assert.equal(limiteAtingido(c, estado, '2026-10-20T14:00:00.000Z'), true);
  const avisos = [];
  const resultado = await vigiar(c, { relogio: () => new Date('2026-10-20T14:05:00.000Z'), avisar: (e) => avisos.push(e.gemeo), esperar: async () => {} });
  assert.equal(resultado, 'limite');
  assert.deepEqual(avisos, ['perseguidor']);
});

test('vigiar termina sozinho quando a tarefa é encerrada', async () => {
  const c = experimento();
  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  let voltas = 0;
  const resultado = await vigiar(c, {
    relogio: () => new Date('2026-10-20T10:01:00.000Z'),
    avisar: () => assert.fail('não devia avisar'),
    esperar: async () => {
      voltas += 1;
      if (voltas === 2) gravarEstado(c.estado, { par: 'p2', gemeo: 'escudo', tipo: 'tarefa' });
    },
  });
  assert.equal(resultado, 'encerrada');
});

test('alteração: exige par integrado, 5 dias de intervalo, ordem sorteada e jogo/ limpo', async () => {
  const c = experimento({ alteracaoPrimeiro: 'patrulheiro' });
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'], inicio: '2026-10-20T10:00:00.000Z' });
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-20T12:00:00.000Z' });
  assert.throws(() => iniciarAlteracao(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-28T10:00:00.000Z' }), /fim-p1/);
  criarEtiqueta(c.raiz, 'fim-p1');
  assert.throws(() => iniciarAlteracao(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-22T12:45:00.000Z' }), /faltam 3 dia/);
  assert.throws(() => iniciarAlteracao(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-28T10:00:00.000Z' }), /começam por patrulheiro/);
  writeFileSync(join(c.modulos, 'sobra.js'), 'export const x = 1;\n');
  assert.throws(() => iniciarAlteracao(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-28T10:00:00.000Z' }), /não commitadas/);
  writeFileSync(join(c.modulos, 'sobra.js'), '');
  assert.throws(() => iniciarAlteracao(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-28T10:00:00.000Z' }), /não commitadas/);
});

test('alteração aceita começa no ramo próprio, sem IA e com limite de 45 min', async () => {
  const c = experimento({ alteracaoPrimeiro: 'patrulheiro' });
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'], inicio: '2026-10-20T10:00:00.000Z' });
  await executarTarefa(c, { gemeo: 'patrulheiro', respostas: ['30', 'perseguidor', '10'], inicio: '2026-10-20T12:00:00.000Z' });
  criarEtiqueta(c.raiz, 'fim-p1');
  const estado = iniciarAlteracao(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-28T10:00:00.000Z' });
  assert.equal(estado.tipo, 'alteracao');
  assert.equal(estado.condicao, 'sem-ia');
  assert.equal(estado.limiteMin, 45);
  assert.equal(ramoAtual(c.raiz), 'p1-patrulheiro-alteracao');
});

test('defeitos escapados ficam registrados com a origem', () => {
  const c = experimento();
  registrarDefeito(c, { par: 'p1', gemeo: 'perseguidor', origem: 'integracao', descricao: 'some ao trocar de sala', ts: '2026-11-01T10:00:00.000Z' });
  assert.deepEqual(lerCsv(join(c.dados, 'defeitos.csv')), [{ ts: '2026-11-01T10:00:00.000Z', par: 'p1', gemeo: 'perseguidor', origem: 'integracao', descricao: 'some ao trocar de sala' }]);
  assert.throws(() => registrarDefeito(c, { par: 'p1', gemeo: 'perseguidor', origem: 'qualquer', descricao: 'x', ts: '2026-11-01T10:00:00.000Z' }), /origem/);
});

test('arquivo do módulo fora do padrão de nomes vira aviso no diário ao encerrar', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'], antesDaEntrega: (cc) => writeFileSync(join(cc.modulos, 'perseguidor-rota.js'), 'export const rota = [];\n') });
  const aviso = lerCsv(c.diario).find((e) => e.evento === 'aviso-metricas');
  assert.equal(aviso?.detalhe, 'jogo/modulos/perseguidor-rota.js');
});

test('erro dos ganchos durante uma tarefa com IA fica registrado ao encerrar', async () => {
  const c = experimento();
  await executarTarefa(c, { gemeo: 'perseguidor', respostas: ['45'] });
  iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-21T10:00:00.000Z' });
  writeFileSync(c.errosGanchos, '2026-10-20T09:00:00.000Z erro antigo\n2026-10-21T10:05:00.000Z Error: falhou\n    at linha da pilha\n');
  escreverModulo(c, 'patrulheiro');
  entregar(c, { ts: '2026-10-21T10:30:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-21T10:31:00.000Z'), saida: silencio });
  await encerrarTarefa(c, { ts: '2026-10-21T10:35:00.000Z', perguntador: criarPerguntador(['30', 'patrulheiro', '20']), medir: async () => {}, saida: silencio });
  assert.equal(lerCsv(c.diario).find((e) => e.evento === 'erro-ganchos')?.valor, '1');
});
