import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aoEnviarPrompt } from '../ganchos/antes-do-prompt.mjs';
import { aoTerminarResposta } from '../ganchos/fim-da-resposta.mjs';
import { aoSairDoClaude } from '../ia.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { gravarCsv, lerCsv } from '../lib/csv.mjs';
import { criarEtiqueta, git } from '../lib/git.mjs';
import { iniciarTarefa } from '../lib/tarefa.mjs';
import { COLUNAS_SORTEIO } from '../sorteio.mjs';
import { apagarRepo, criarRepoTemporario } from './apoio/repo-temporario.mjs';

const repos = [];
after(() => repos.forEach(apagarRepo));
const GANCHO_PROMPT = fileURLToPath(new URL('../ganchos/antes-do-prompt.mjs', import.meta.url));

function prepararComIa() {
  const raiz = criarRepoTemporario();
  repos.push(raiz);
  const c = caminhos(raiz);
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, [{ par: 'p1', gemeo_ia: 'patrulheiro', gemeo_sem_ia: 'perseguidor', ordem: 'ia-primeiro', primeiro: 'patrulheiro', alteracao_primeiro: 'patrulheiro' }]);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'sorteio']);
  criarEtiqueta(raiz, 'inicio-p1');
  iniciarTarefa(c, { par: 'p1', gemeo: 'patrulheiro', ts: '2026-10-20T10:00:00.000Z' });
  return c;
}

const entrada = (prompt) => ({ session_id: 's1', transcript_path: 'C:/nao/existe.jsonl', prompt, permission_mode: 'acceptEdits' });
const ultimoCommit = (c) => git(c.raiz, ['log', '-1', '--format=%s|%an']);

test('sem tarefa com IA em andamento, os ganchos não fazem nada', () => {
  const raiz = criarRepoTemporario();
  repos.push(raiz);
  const c = caminhos(raiz);
  assert.equal(aoEnviarPrompt({ c, entrada: entrada('oi') }), null);
  assert.equal(aoTerminarResposta({ c, entrada: {} }), null);
  assert.deepEqual(lerCsv(c.eventosIa), []);
});

test('prompt, resposta e novo prompt geram commits separados por origem', () => {
  const c = prepararComIa();
  writeFileSync(join(c.modulos, 'patrulheiro.js'), '// esboço manual\n');
  aoEnviarPrompt({ c, entrada: entrada('implemente o módulo'), ts: '2026-10-20T10:01:00.000Z' });
  assert.equal(ultimoCommit(c), 'manual: antes do prompt 1 p1-patrulheiro|Teste');
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export function instalar() {}\n');
  aoTerminarResposta({ c, entrada: entrada(), ts: '2026-10-20T10:03:00.000Z' });
  assert.equal(ultimoCommit(c), 'ia: resposta 1 p1-patrulheiro|claude-code');
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export function instalar(jogo) {}\n');
  aoEnviarPrompt({ c, entrada: entrada('corrija o nome'), ts: '2026-10-20T10:05:00.000Z' });
  assert.equal(ultimoCommit(c), 'manual: antes do prompt 2 p1-patrulheiro|Teste');
  const eventos = lerCsv(c.eventosIa);
  assert.deepEqual(eventos.map((e) => `${e.evento}${e.n}`), ['prompt1', 'resposta1', 'prompt2']);
  const prompts = readFileSync(join(c.prompts, 'p1-patrulheiro.md'), 'utf8');
  assert.match(prompts, /## Prompt 1/);
  assert.match(prompts, /corrija o nome/);
});

test('resposta interrompida com Esc (sem Stop) vira ia-interrompida no prompt seguinte', () => {
  const c = prepararComIa();
  aoEnviarPrompt({ c, entrada: entrada('faça'), ts: '2026-10-20T10:01:00.000Z' });
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export const metade = 1;\n');
  aoEnviarPrompt({ c, entrada: entrada('continue'), ts: '2026-10-20T10:04:00.000Z' });
  assert.equal(ultimoCommit(c), 'ia-interrompida: resposta 1 p1-patrulheiro|claude-code');
  assert.deepEqual(lerCsv(c.eventosIa).map((e) => `${e.evento}${e.n}`), ['prompt1', 'interrompida1', 'prompt2']);
});

test('o gancho como processo não escreve na saída e sai com 0, mesmo com entrada inválida', () => {
  const c = prepararComIa();
  const env = { ...process.env, TCC_RAIZ: c.raiz };
  const invalido = spawnSync(process.execPath, [GANCHO_PROMPT], { input: 'isto não é json', env, encoding: 'utf8' });
  assert.equal(invalido.status, 0);
  assert.equal(invalido.stdout, '');
  const valido = spawnSync(process.execPath, [GANCHO_PROMPT], { input: JSON.stringify(entrada('oi')), env, encoding: 'utf8' });
  assert.equal(valido.status, 0);
  assert.equal(valido.stdout, '');
  assert.equal(lerCsv(c.eventosIa).filter((e) => e.evento === 'prompt').length, 2);
});

test('comando de barra (como /exit) não conta como prompt nem deixa pendência da IA', () => {
  const c = prepararComIa();
  writeFileSync(join(c.modulos, 'patrulheiro.js'), '// esboço manual\n');
  assert.equal(aoEnviarPrompt({ c, entrada: entrada('/exit'), ts: '2026-10-20T10:01:00.000Z' }), null);
  aoEnviarPrompt({ c, entrada: entrada('implemente o módulo'), ts: '2026-10-20T10:02:00.000Z' });
  assert.equal(ultimoCommit(c), 'manual: antes do prompt 1 p1-patrulheiro|Teste');
  assert.deepEqual(lerCsv(c.eventosIa).map((e) => `${e.evento}${e.n}`), ['comando', 'prompt1']);
});

test('sair do Claude Code com um prompt sem resposta commita o pendente como ia-interrompida', () => {
  const c = prepararComIa();
  aoEnviarPrompt({ c, entrada: entrada('faça'), ts: '2026-10-20T10:01:00.000Z' });
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export const metade = 1;\n');
  assert.equal(aoSairDoClaude(c, { ts: '2026-10-20T10:03:00.000Z' }).origem, 'ia-interrompida');
  assert.equal(ultimoCommit(c), 'ia-interrompida: fim da sessao p1-patrulheiro|claude-code');
  assert.deepEqual(lerCsv(c.eventosIa).map((e) => `${e.evento}${e.n}`), ['prompt1', 'interrompida1']);
});

test('sair do Claude Code depois de uma resposta não commita nada', () => {
  const c = prepararComIa();
  aoEnviarPrompt({ c, entrada: entrada('faça'), ts: '2026-10-20T10:01:00.000Z' });
  aoTerminarResposta({ c, entrada: entrada(), ts: '2026-10-20T10:02:00.000Z' });
  writeFileSync(join(c.modulos, 'patrulheiro.js'), 'export const manual = 1;\n');
  assert.equal(aoSairDoClaude(c, { ts: '2026-10-20T10:03:00.000Z' }), null);
  assert.equal(ultimoCommit(c), 'sorteio|Teste');
});
