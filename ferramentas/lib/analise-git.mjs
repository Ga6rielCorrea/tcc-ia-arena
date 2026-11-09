import { execFileSync } from 'node:child_process';
import { AUTOR_IA } from './git.mjs';

const EMAIL_DA_IA = /<([^>]+)>/.exec(AUTOR_IA)[1];
const ehTeste = (arquivo) => arquivo.endsWith('.test.js');
const caminhosDoModulo = (gemeo) => [`jogo/modulos/${gemeo}.js`, `jogo/modulos/${gemeo}`];

const CONFIGURACAO_FIXA = [
  'diff.noprefix=false', 'diff.mnemonicPrefix=false', 'diff.interHunkContext=0', 'diff.relative=false', 'log.showSignature=false',
  'core.quotePath=false', 'color.ui=false', 'blame.ignoreRevsFile=', 'blame.markUnblamableLines=false', 'blame.markIgnoredLines=false',
].flatMap((item) => ['-c', item]);

function gitBruto(raiz, args) {
  return execFileSync('git', [...CONFIGURACAO_FIXA, ...args], { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

function contarNumstat(raiz, de, ate, gemeo) {
  let adicionadas = 0;
  let removidas = 0;
  for (const linha of gitBruto(raiz, ['diff', '--numstat', '--no-renames', '--no-ext-diff', '--no-textconv', de, ate, '--', ...caminhosDoModulo(gemeo)]).split('\n')) {
    const [mais, menos, arquivo] = linha.split('\t');
    if (!arquivo || mais === '-' || ehTeste(arquivo)) continue;
    adicionadas += Number(mais);
    removidas += Number(menos);
  }
  return { adicionadas, removidas };
}

export function linhasModificadas(raiz, { de, ate, gemeo }) {
  return contarNumstat(raiz, de, ate, gemeo);
}

function trechosRemovidos(raiz, pai, commit, gemeo) {
  const trechos = [];
  let arquivo = null;
  let noCabecalho = false;
  for (const linha of gitBruto(raiz, ['diff', '-U0', '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', pai, commit, '--', ...caminhosDoModulo(gemeo)]).split('\n')) {
    if (linha.startsWith('diff --git ')) {
      arquivo = null;
      noCabecalho = true;
      continue;
    }
    if (noCabecalho && linha.startsWith('--- ')) {
      const nome = linha.slice(4);
      arquivo = nome.startsWith('a/') && !ehTeste(nome) ? nome.slice(2) : null;
      continue;
    }
    const trecho = /^@@ -(\d+)(?:,(\d+))? \+/.exec(linha);
    if (!trecho) continue;
    noCabecalho = false;
    const quantidade = trecho[2] === undefined ? 1 : Number(trecho[2]);
    if (arquivo && quantidade > 0) trechos.push({ arquivo, inicio: Number(trecho[1]), quantidade });
  }
  return trechos;
}

function linhasDaIaRemovidas(raiz, pai, trechos, commitsDaIa) {
  let total = 0;
  for (const { arquivo, inicio, quantidade } of trechos) {
    let atual = null;
    for (const linha of gitBruto(raiz, ['blame', '--porcelain', '-L', `${inicio},+${quantidade}`, pai, '--', arquivo]).split('\n')) {
      const cabecalho = /^([0-9a-f]{40}) \d+ \d+/.exec(linha);
      if (cabecalho) {
        atual = cabecalho[1];
        continue;
      }
      if (linha.startsWith('\t') && commitsDaIa.has(atual)) total += 1;
    }
  }
  return total;
}

export function linhasDaIa(raiz, { de, ate, gemeo }) {
  const commits = gitBruto(raiz, ['log', '--reverse', '--format=%H%x09%ae', `${de}..${ate}`])
    .split('\n')
    .filter(Boolean)
    .map((linha) => linha.split('\t'));
  const commitsDaIa = new Set(commits.filter(([, email]) => email === EMAIL_DA_IA).map(([sha]) => sha));
  let lIa = 0;
  let lAlt = 0;
  for (const [sha] of commits) {
    if (commitsDaIa.has(sha)) lIa += contarNumstat(raiz, `${sha}^`, sha, gemeo).adicionadas;
    else lAlt += linhasDaIaRemovidas(raiz, `${sha}^`, trechosRemovidos(raiz, `${sha}^`, sha, gemeo), commitsDaIa);
  }
  return { lIa, lAlt };
}
