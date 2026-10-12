import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ler = (relativo) => readFileSync(`${RAIZ}${relativo}`, 'utf8');

test('os ganchos apontam para scripts que existem', () => {
  const config = JSON.parse(ler('.claude/settings.json'));
  for (const evento of ['UserPromptSubmit', 'Stop']) {
    const comando = config.hooks[evento][0].hooks[0].command;
    const script = /ferramentas\/ganchos\/[a-z-]+\.mjs/.exec(comando)[0];
    assert.ok(existsSync(`${RAIZ}${script}`), script);
  }
});

test('a configuração do projeto deixa o Claude Code limpo e reproduzível', () => {
  const config = JSON.parse(ler('.claude/settings.json'));
  assert.equal(config.env.DISABLE_AUTOUPDATER, '1');
  assert.equal(config.autoMemoryEnabled, false);
  assert.equal(config.disableClaudeAiConnectors, true);
  assert.equal(config.effortLevel, 'high');
  assert.ok(Object.values(config.enabledPlugins).every((ativo) => ativo === false));
  for (const regra of ['Read(//c/Users/gabri/Documents/tcc-ia-jogos-avaliacao/**)', 'Read(./dados/**)', 'Edit(./jogo/nucleo/**)', 'Bash(git checkout *)', 'Bash(git commit *)', 'Bash(npm install *)']) {
    assert.ok(config.permissions.deny.includes(regra), regra);
  }
  assert.deepEqual(JSON.parse(ler('ferramentas/mcp-vazio.json')), { mcpServers: {} });
});

test('o CLAUDE.md é neutro: não fala do experimento nem da bateria', () => {
  const texto = ler('CLAUDE.md').toLowerCase();
  for (const termo of ['experimento', 'bateria', 'avaliacao', 'avaliação', 'sorteio', 'tcc']) assert.ok(!texto.includes(termo), termo);
});
