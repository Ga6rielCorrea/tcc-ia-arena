import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ambienteDoClaude, argumentosDoClaude, conferirVersao, configuracaoLocal, exigirTarefaComIa, fixarReferencia, MODELO } from '../ia.mjs';
import { caminhos } from '../lib/caminhos.mjs';
import { gravarEstado } from '../lib/estado.mjs';

const raiz = mkdtempSync(join(tmpdir(), 'tcc-ia-'));
mkdirSync(join(raiz, 'dados'));
after(() => rmSync(raiz, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
const c = caminhos(raiz);

test('o lançador fixa modelo, esforço, modo de permissão e MCP vazio', () => {
  const args = argumentosDoClaude(c);
  assert.equal(MODELO, 'claude-opus-5-5');
  assert.deepEqual(args.slice(0, 6), ['--model', 'claude-opus-5-5', '--effort', 'high', '--permission-mode', 'acceptEdits']);
  assert.ok(args.includes('--strict-mcp-config'));
  assert.equal(args.at(-1), join(raiz, 'ferramentas', 'mcp-vazio.json'));
});

test('o ambiente desliga atualização automática, memória automática e conectores do claude.ai', () => {
  const env = ambienteDoClaude({ PATH: 'x' });
  assert.equal(env.PATH, 'x');
  assert.equal(env.DISABLE_AUTOUPDATER, '1');
  assert.equal(env.CLAUDE_CODE_DISABLE_AUTO_MEMORY, '1');
  assert.equal(env.ENABLE_CLAUDEAI_MCP_SERVERS, 'false');
});

test('a primeira versão vira referência; mudança depois é avisada', () => {
  assert.deepEqual(conferirVersao(c, '2.1.289 (Claude Code)'), { mudou: false, registrada: '2.1.289 (Claude Code)' });
  assert.equal(conferirVersao(c, '2.1.289 (Claude Code)').mudou, false);
  assert.equal(conferirVersao(c, '2.1.300 (Claude Code)').mudou, true);
});

test('o lançador só abre numa tarefa COM IA, não pausada', () => {
  assert.throws(() => exigirTarefaComIa(c), /nenhuma tarefa/);
  gravarEstado(c.estado, { par: 'p1', gemeo: 'perseguidor', condicao: 'sem-ia', pausado: false });
  assert.throws(() => exigirTarefaComIa(c), /SEM IA/);
  gravarEstado(c.estado, { par: 'p1', gemeo: 'patrulheiro', condicao: 'ia', pausado: true });
  assert.throws(() => exigirTarefaComIa(c), /pausada/);
  gravarEstado(c.estado, { par: 'p1', gemeo: 'patrulheiro', condicao: 'ia', pausado: false });
  assert.equal(exigirTarefaComIa(c).gemeo, 'patrulheiro');
});

test('a conferência antes do piloto fixa a versão de referência e diz qual era a anterior', () => {
  const c2 = caminhos(join(raiz, 'referencia'));
  assert.deepEqual(fixarReferencia(c2, '2.1.296 (Claude Code)'), { anterior: null, registrada: '2.1.296 (Claude Code)' });
  assert.deepEqual(fixarReferencia(c2, '2.1.300 (Claude Code)'), { anterior: '2.1.296 (Claude Code)', registrada: '2.1.300 (Claude Code)' });
  assert.equal(conferirVersao(c2, '2.1.300 (Claude Code)').mudou, false);
});

test('aprovações permanentes em .claude/settings.local.json são detectadas', () => {
  const c3 = caminhos(join(raiz, 'local'));
  assert.equal(configuracaoLocal(c3), null);
  mkdirSync(join(c3.raiz, '.claude'), { recursive: true });
  writeFileSync(join(c3.raiz, '.claude', 'settings.local.json'), '{}');
  assert.equal(configuracaoLocal(c3), join(c3.raiz, '.claude', 'settings.local.json'));
});
