import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avaliar } from '../../avaliar.mjs';
import { caminhos } from '../../lib/caminhos.mjs';
import { gravarCsv } from '../../lib/csv.mjs';
import { criarEtiqueta, git } from '../../lib/git.mjs';
import { criarPerguntador } from '../../lib/pergunta.mjs';
import { encerrarTarefa, entregar, iniciarTarefa } from '../../lib/tarefa.mjs';
import { COLUNAS_SORTEIO } from '../../sorteio.mjs';
import { apagarRepo, criarRepoTemporario } from './repo-temporario.mjs';

const silencio = { write() {} };

function suiteMinima(gemeo) {
  return [
    "import { test } from 'node:test';",
    "import assert from 'node:assert/strict';",
    "import { join } from 'node:path';",
    "import { pathToFileURL } from 'node:url';",
    "test('R1 - instalar existe', async () => {",
    `  const mod = await import(pathToFileURL(join(process.env.JOGO_RAIZ, 'modulos', '${gemeo}.js')).href);`,
    "  assert.equal(typeof mod.instalar, 'function');",
    '});',
    '',
  ].join('\n');
}

export function prepararExperimento({ gemeoIa = 'patrulheiro', primeiro = 'perseguidor', alteracaoPrimeiro = primeiro } = {}) {
  const raiz = criarRepoTemporario();
  const extra = mkdtempSync(join(tmpdir(), 'tcc-exp-'));
  const variaveis = { TCC_AVALIACAO: join(extra, 'avaliacao'), TCC_BACKUP: join(extra, 'backup'), TCC_TRANSCRICOES_CLAUDE: join(extra, 'claude') };
  const salvas = {};
  for (const [chave, valor] of Object.entries(variaveis)) {
    salvas[chave] = process.env[chave];
    process.env[chave] = valor;
  }
  const c = caminhos(raiz);
  for (const [chave, valor] of Object.entries(salvas)) {
    if (valor === undefined) delete process.env[chave];
    else process.env[chave] = valor;
  }
  mkdirSync(c.transcricoesClaude, { recursive: true });
  for (const pasta of [c.bateria, c.alteracoes]) {
    mkdirSync(pasta, { recursive: true });
    for (const gemeo of ['patrulheiro', 'perseguidor']) {
      writeFileSync(join(pasta, `p1-${gemeo}.test.mjs`), suiteMinima(gemeo));
      writeFileSync(join(pasta, `p1-${gemeo}.itens.json`), JSON.stringify({ automaticos: ['R1 - instalar existe'], visuais: [] }));
    }
  }
  writeFileSync(join(c.alteracoes, 'p1-patrulheiro.md'), '# Alteração do patrulheiro\n\nA pausa em cada ponto passa a ser de 1 s.\n');
  const gemeoSemIa = gemeoIa === 'patrulheiro' ? 'perseguidor' : 'patrulheiro';
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, [{ par: 'p1', gemeo_ia: gemeoIa, gemeo_sem_ia: gemeoSemIa, ordem: primeiro === gemeoIa ? 'ia-primeiro' : 'ia-depois', primeiro, alteracao_primeiro: alteracaoPrimeiro }]);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'sorteio']);
  criarEtiqueta(raiz, 'inicio-p1');
  return { c, limpar: () => { apagarRepo(raiz); rmSync(extra, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } };
}

export function escreverModulo(c, gemeo, corpo = 'export function instalar() {}\n') {
  writeFileSync(join(c.modulos, `${gemeo}.js`), corpo);
}

export async function executarTarefa(c, { gemeo, respostas, medir = async () => {}, inicio = '2026-10-20T10:00:00.000Z', antesDaEntrega = () => {} }) {
  const base = Date.parse(inicio);
  const em = (minutos) => new Date(base + minutos * 60_000).toISOString();
  iniciarTarefa(c, { par: 'p1', gemeo, ts: em(0) });
  escreverModulo(c, gemeo);
  antesDaEntrega(c);
  entregar(c, { ts: em(40) });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date(em(41)), saida: silencio });
  return encerrarTarefa(c, { ts: em(45), perguntador: criarPerguntador(respostas), medir, saida: silencio });
}
