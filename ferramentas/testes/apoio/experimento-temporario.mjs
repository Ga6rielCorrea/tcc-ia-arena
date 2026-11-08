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

export function prepararExperimento({ gemeoIa = 'patrulheiro', primeiro = 'perseguidor', alteracaoPrimeiro = primeiro, etiquetas = ['inicio-p1'] } = {}) {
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
  const suites = { [c.bateria]: ['p0-moeda', 'p1-patrulheiro', 'p1-perseguidor'], [c.alteracoes]: ['p1-patrulheiro', 'p1-perseguidor'] };
  for (const [pasta, nomes] of Object.entries(suites)) {
    mkdirSync(pasta, { recursive: true });
    for (const nome of nomes) {
      writeFileSync(join(pasta, `${nome}.test.mjs`), suiteMinima(nome.slice(3)));
      writeFileSync(join(pasta, `${nome}.itens.json`), JSON.stringify({ automaticos: ['R1 - instalar existe'], visuais: [] }));
    }
  }
  writeFileSync(join(c.alteracoes, 'p1-patrulheiro.md'), '# Alteração do patrulheiro\n\nA pausa em cada ponto passa a ser de 1 s.\n');
  const gemeoSemIa = gemeoIa === 'patrulheiro' ? 'perseguidor' : 'patrulheiro';
  gravarCsv(c.sorteio, COLUNAS_SORTEIO, [
    { posicao: 0, par: 'p0', gemeo_ia: 'moeda', gemeo_sem_ia: 'coracao', ordem: 'so-ia', primeiro: 'moeda', alteracao_primeiro: '' },
    { posicao: 1, par: 'p1', gemeo_ia: gemeoIa, gemeo_sem_ia: gemeoSemIa, ordem: primeiro === gemeoIa ? 'ia-primeiro' : 'ia-depois', primeiro, alteracao_primeiro: alteracaoPrimeiro },
    { posicao: 2, par: 'p4', gemeo_ia: 'recordes', gemeo_sem_ia: 'configuracoes', ordem: 'ia-depois', primeiro: 'configuracoes', alteracao_primeiro: 'recordes' },
  ]);
  git(raiz, ['add', '-A']);
  git(raiz, ['commit', '-q', '-m', 'sorteio']);
  for (const etiqueta of etiquetas) criarEtiqueta(raiz, etiqueta);
  return { c, limpar: () => { apagarRepo(raiz); rmSync(extra, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } };
}

export function escreverModulo(c, gemeo, corpo = 'export function instalar() {}\n') {
  writeFileSync(join(c.modulos, `${gemeo}.js`), corpo);
}

export async function executarTarefa(c, { par = 'p1', gemeo, respostas, medir = async () => {}, inicio = '2026-10-20T10:00:00.000Z', antesDaEntrega = () => {} }) {
  const base = Date.parse(inicio);
  const em = (minutos) => new Date(base + minutos * 60_000).toISOString();
  iniciarTarefa(c, { par, gemeo, ts: em(0) });
  escreverModulo(c, gemeo);
  antesDaEntrega(c);
  entregar(c, { ts: em(40) });
  await avaliar({ c, perguntador: criarPerguntador([]), relogio: () => new Date(em(41)), saida: silencio });
  return encerrarTarefa(c, { ts: em(45), perguntador: criarPerguntador(respostas), medir, saida: silencio });
}
