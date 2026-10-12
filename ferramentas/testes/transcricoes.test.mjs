import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { registrarEventoIa } from '../lib/commits.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { copiarTranscricoes, registrarResumoIa, resumirTranscricao, sessoesNoIntervalo } from '../transcricoes.mjs';

const pastas = [];
function pasta(prefixo) {
  const p = mkdtempSync(join(tmpdir(), prefixo));
  pastas.push(p);
  return p;
}
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

const linha = (objeto) => JSON.stringify(objeto);
const TRANSCRICAO = [
  linha({ type: 'user', message: { role: 'user', content: 'faça o módulo' } }),
  linha({ type: 'assistant', message: { id: 'm1', model: 'claude-opus-5-5', usage: { input_tokens: 100, output_tokens: 10, cache_creation_input_tokens: 5, cache_read_input_tokens: 1 } } }),
  linha({ type: 'assistant', message: { id: 'm1', model: 'claude-opus-5-5', usage: { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 5, cache_read_input_tokens: 1 } } }),
  linha({ type: 'assistant', message: { id: 'm2', model: 'claude-opus-5-5', usage: { input_tokens: 50, output_tokens: 5 } } }),
  'linha quebrada {',
  '',
].join('\n');

test('resumo conta cada mensagem uma vez e ignora linhas inválidas', () => {
  const r = resumirTranscricao(TRANSCRICAO);
  assert.equal(r.mensagens, 2);
  assert.equal(r.tokensEntrada, 150);
  assert.equal(r.tokensSaida, 25);
  assert.equal(r.tokensCacheCriacao, 5);
  assert.equal(r.tokensCacheLeitura, 1);
  assert.deepEqual(r.modelos, ['claude-opus-5-5']);
});

test('copia as transcrições citadas nos eventos e grava o resumo', () => {
  const raiz = pasta('tcc-tr-');
  const origem = join(pasta('tcc-claude-'), 'sessao-1.jsonl');
  writeFileSync(origem, TRANSCRICAO);
  const c = caminhos(raiz);
  const estado = { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', condicao: 'ia' };
  registrarEventoIa(c, estado, { ts: '2026-10-20T10:01:00.000Z', evento: 'prompt', n: 1, transcricao: origem });
  registrarEventoIa(c, estado, { ts: '2026-10-20T10:02:00.000Z', evento: 'resposta', n: 1, transcricao: origem });
  const copiados = copiarTranscricoes(c, estado);
  assert.equal(copiados.length, 1);
  const resumo = registrarResumoIa(c, estado, copiados);
  assert.equal(resumo.prompts, 1);
  assert.equal(resumo.respostas, 1);
  assert.equal(resumo.tokens_saida, 25);
  assert.equal(lerCsv(c.resumoIa).length, 1);
});

test('sessoesNoIntervalo acha sessões do Claude ativas durante a tarefa', () => {
  const projeto = pasta('tcc-proj-');
  const agora = Date.now();
  writeFileSync(join(projeto, 'dentro.jsonl'), '{}');
  writeFileSync(join(projeto, 'antes.jsonl'), '{}');
  writeFileSync(join(projeto, 'nota.txt'), '{}');
  utimesSync(join(projeto, 'antes.jsonl'), new Date(agora - 2 * 3600e3), new Date(agora - 2 * 3600e3));
  const anterior = process.env.TCC_TRANSCRICOES_CLAUDE;
  process.env.TCC_TRANSCRICOES_CLAUDE = projeto;
  const c = caminhos(pasta('tcc-raiz-'));
  if (anterior === undefined) delete process.env.TCC_TRANSCRICOES_CLAUDE;
  else process.env.TCC_TRANSCRICOES_CLAUDE = anterior;
  const achadas = sessoesNoIntervalo(c, new Date(agora - 3600e3).toISOString(), new Date(agora + 3600e3).toISOString());
  assert.deepEqual(achadas, ['dentro.jsonl']);
});

test('as transcrições dos subagentes da sessão também são copiadas e contadas', () => {
  const raiz = pasta('tcc-tr-');
  const projeto = pasta('tcc-claude-');
  const origem = join(projeto, 'sessao-2.jsonl');
  writeFileSync(origem, TRANSCRICAO);
  mkdirSync(join(projeto, 'sessao-2', 'subagents'), { recursive: true });
  writeFileSync(join(projeto, 'sessao-2', 'subagents', 'agent-x.jsonl'), linha({ type: 'assistant', message: { id: 's1', model: 'claude-haiku-5-5', usage: { input_tokens: 7, output_tokens: 4 } } }));
  const c = caminhos(raiz);
  const estado = { par: 'p1', gemeo: 'patrulheiro', tipo: 'tarefa', condicao: 'ia' };
  registrarEventoIa(c, estado, { ts: '2026-10-20T10:01:00.000Z', evento: 'prompt', n: 1, transcricao: origem });
  const copiados = copiarTranscricoes(c, estado);
  assert.equal(copiados.length, 2);
  const resumo = registrarResumoIa(c, estado, copiados);
  assert.equal(resumo.sessoes, 1);
  assert.equal(resumo.subagentes, 1);
  assert.equal(resumo.tokens_saida, 29);
  assert.equal(resumo.modelos, 'claude-haiku-5-5 claude-opus-5-5');
});
