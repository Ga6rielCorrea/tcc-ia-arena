import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acharInicio, conferirInicio } from '../verificar-ia.mjs';

const LIMPO = { type: 'system', subtype: 'init', model: 'claude-opus-5-5', permissionMode: 'acceptEdits', tools: ['Bash', 'Read', 'Edit', 'Write'], mcp_servers: [], slash_commands: ['init', 'review'] };

test('acharInicio pega a linha system/init no meio da saída', () => {
  const saida = ['aviso qualquer', JSON.stringify({ type: 'other' }), JSON.stringify(LIMPO), JSON.stringify({ type: 'result' })].join('\n');
  assert.equal(acharInicio(saida).model, 'claude-opus-5-5');
  assert.equal(acharInicio('nada aqui'), null);
});

test('configuração limpa não tem problemas', () => {
  assert.deepEqual(conferirInicio(LIMPO), []);
});

test('aponta modelo errado, MCP e itens de plugins pessoais', () => {
  const sujo = { ...LIMPO, model: 'claude-sonnet-5-5', tools: [...LIMPO.tools, 'mcp__serena__find_symbol'], mcp_servers: [{ name: 'serena', status: 'connected' }], slash_commands: ['superpowers:brainstorming'] };
  const problemas = conferirInicio(sujo).join(' | ');
  assert.match(problemas, /modelo claude-sonnet-5-5/);
  assert.match(problemas, /ferramentas MCP/);
  assert.match(problemas, /servidores MCP/);
  assert.match(problemas, /plugins pessoais/);
});
