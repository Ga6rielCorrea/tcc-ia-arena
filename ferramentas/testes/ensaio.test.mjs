import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { avaliar } from '../avaliar.mjs';
import { aoEnviarPrompt } from '../ganchos/antes-do-prompt.mjs';
import { aoTerminarResposta } from '../ganchos/fim-da-resposta.mjs';
import { integrarPar } from '../integrar.mjs';
import { lerCsv } from '../lib/csv.mjs';
import { git } from '../lib/git.mjs';
import { criarPerguntador } from '../lib/pergunta.mjs';
import { encerrarTarefa, entregar, eventosDaTarefa, iniciarTarefa } from '../lib/tarefa.mjs';
import { tempoAtivo } from '../lib/tempo.mjs';
import { escreverModulo, prepararExperimento } from './apoio/experimento-temporario.mjs';

const limpezas = [];
after(() => limpezas.forEach((f) => f()));
const silencio = { write() {} };
const MODULO = 'export function instalar(jogo) {\n  jogo.aoNovaPartida.push(() => {});\n}\n';

test('ensaio geral: par p1 do início à integração', async () => {
  const { c, limpar } = prepararExperimento({ gemeoIa: 'patrulheiro', primeiro: 'perseguidor' });
  limpezas.push(limpar);

  iniciarTarefa(c, { par: 'p1', gemeo: 'perseguidor', ts: '2026-10-20T10:00:00.000Z' });
  escreverModulo(c, 'perseguidor', MODULO);
  entregar(c, { ts: '2026-10-20T10:50:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-20T10:51:00.000Z'), saida: silencio });
  await encerrarTarefa(c, { ts: '2026-10-20T10:55:00.000Z', perguntador: criarPerguntador(['50']), saida: silencio });

  const transcricao = join(c.transcricoesClaude, 'sessao-ensaio.jsonl');
  writeFileSync(transcricao, `${JSON.stringify({ type: 'assistant', message: { id: 'm1', model: 'claude-opus-5-5', usage: { input_tokens: 1000, output_tokens: 200 } } })}\n`);
  iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-21T10:00:00.000Z' });
  const entrada = { session_id: 's1', transcript_path: transcricao, prompt: 'Implemente a especificação docs/especificacoes/p1-patrulheiro.md' };
  aoEnviarPrompt({ c, entrada, ts: '2026-10-21T10:02:00.000Z' });
  escreverModulo(c, 'patrulheiro', MODULO);
  aoTerminarResposta({ c, entrada, ts: '2026-10-21T10:06:00.000Z' });
  escreverModulo(c, 'patrulheiro', `${MODULO}export const ajuste = 1;\n`);
  entregar(c, { ts: '2026-10-21T10:20:00.000Z' });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date('2026-10-21T10:21:00.000Z'), saida: silencio });
  await encerrarTarefa(c, { ts: '2026-10-21T10:25:00.000Z', perguntador: criarPerguntador(['30', 'patrulheiro', '40']), saida: silencio });

  integrarPar(c, { par: 'p1' });

  const semIa = tempoAtivo(eventosDaTarefa(c, 'p1', 'perseguidor', 'tarefa'));
  const comIa = tempoAtivo(eventosDaTarefa(c, 'p1', 'patrulheiro', 'tarefa'));
  assert.deepEqual([semIa.total, semIa.ateEntrega], [3300, 3000]);
  assert.deepEqual([comIa.total, comIa.ateEntrega], [1500, 1200]);
  assert.equal(lerCsv(c.metricas).length, 2);
  assert.equal(lerCsv(c.avaliacoes).length, 2);
  assert.deepEqual(lerCsv(c.eventosIa).map((e) => e.evento), ['prompt', 'resposta']);
  assert.equal(lerCsv(c.resumoIa)[0].tokens_saida, '200');
  const autores = git(c.raiz, ['log', '--format=%an %s', 'p1-patrulheiro']).split('\n');
  assert.ok(autores.some((l) => l.startsWith('claude-code ia: resposta 1 p1-patrulheiro')));
  assert.ok(autores.some((l) => l.startsWith('Teste manual: entrega p1-patrulheiro')));
  assert.equal(readdirSync(c.backup).length, 2);
  assert.equal(lerCsv(c.diario).find((e) => e.evento === 'percepcao-par').valor, '40');
});
