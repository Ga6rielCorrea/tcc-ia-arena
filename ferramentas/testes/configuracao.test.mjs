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

test('o agente não lê os planos do preparo nem as transcrições do Claude Code guardadas fora do repositório', () => {
  const { deny } = JSON.parse(ler('.claude/settings.json')).permissions;
  for (const regra of ['Read(//c/Users/gabri/Documents/tcc-ia-jogos-planos/**)', 'Read(//c/Users/gabri/.claude/projects/**)', 'Read(//c/Users/gabri/AppData/Local/Temp/claude/**)']) {
    assert.ok(deny.includes(regra), regra);
  }
});

test('o CLAUDE.md é neutro: não fala do experimento nem da bateria', () => {
  const texto = ler('CLAUDE.md').toLowerCase();
  for (const termo of ['experimento', 'bateria', 'avaliacao', 'avaliação', 'sorteio', 'tcc']) assert.ok(!texto.includes(termo), termo);
});

test('o README e a descrição do package.json, que o agente pode ler, também são neutros', () => {
  const textos = { 'README.md': ler('README.md'), 'descrição do package.json': JSON.parse(ler('package.json')).description };
  for (const [nome, conteudo] of Object.entries(textos)) {
    const texto = conteudo.toLowerCase();
    for (const termo of ['experimento', 'bateria', 'avaliacao', 'avaliação', 'sorteio', 'tcc']) assert.ok(!texto.includes(termo), `${nome}: ${termo}`);
  }
});

test('o agente não recebe o retrato do git nem lê a pasta de trabalho dos planos', () => {
  const config = JSON.parse(ler('.claude/settings.json'));
  assert.equal(config.includeGitInstructions, false);
  assert.ok(config.permissions.deny.includes('Read(./.superpowers/**)'));
});

test('npm test roda só os testes do jogo; a suíte inteira fica em test:tudo', () => {
  const { scripts } = JSON.parse(ler('package.json'));
  assert.equal(scripts.test, scripts['test:jogo']);
  assert.match(scripts['test:tudo'], /ferramentas\/testes/);
});

test('o agente não roda nenhum git nem lê a pasta .git, onde o reflog e os logs mostram as mensagens das tarefas', () => {
  const { deny } = JSON.parse(ler('.claude/settings.json')).permissions;
  for (const regra of ['Bash(git *)', 'Read(./.git/**)']) assert.ok(deny.includes(regra), regra);
});
