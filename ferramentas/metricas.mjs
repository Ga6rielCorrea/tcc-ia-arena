import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { anexarCsv, lerCsv } from './lib/csv.mjs';
import { arquivosAlterados, commitAtual, git } from './lib/git.mjs';

export const COLUNAS_METRICAS = ['ts', 'par', 'gemeo', 'tipo', 'condicao', 'commit', 'arquivos', 'sloc', 'funcoes', 'cc_max', 'cc_media', 'cc_acima_10', 'avisos_eslint', 'duplicacao_pct'];
export const MIN_TOKENS_DUPLICACAO = 30;
export const LIMITE_MCCABE = 10;

const PACOTE_JSCPD = fileURLToPath(new URL('../node_modules/jscpd/package.json', import.meta.url));

export function linhasDeCodigo(fonte) {
  let modo = 'codigo';
  let delimitador = '';
  let temCodigo = false;
  let total = 0;
  for (let i = 0; i < fonte.length; i += 1) {
    const c = fonte[i];
    const proximo = fonte[i + 1];
    if (c === '\n') {
      if (temCodigo) total += 1;
      temCodigo = false;
      if (modo === 'linha' || modo === 'texto') modo = 'codigo';
      continue;
    }
    if (modo === 'linha') continue;
    if (modo === 'bloco') {
      if (c === '*' && proximo === '/') {
        modo = 'codigo';
        i += 1;
      }
      continue;
    }
    if (modo === 'texto') {
      temCodigo = true;
      if (c === '\\') i += 1;
      else if (c === delimitador) modo = 'codigo';
      continue;
    }
    if (modo === 'modelo') {
      if (!/\s/.test(c)) temCodigo = true;
      if (c === '\\') i += 1;
      else if (c === '`') modo = 'codigo';
      continue;
    }
    if (c === '/' && proximo === '/') {
      modo = 'linha';
      i += 1;
      continue;
    }
    if (c === '/' && proximo === '*') {
      modo = 'bloco';
      i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      modo = 'texto';
      delimitador = c;
      temCodigo = true;
      continue;
    }
    if (c === '`') {
      modo = 'modelo';
      temCodigo = true;
      continue;
    }
    if (!/\s/.test(c)) temCodigo = true;
  }
  if (temCodigo) total += 1;
  return total;
}

export function arquivosDoModulo(c, gemeo) {
  const arquivos = [];
  const principal = join(c.modulos, `${gemeo}.js`);
  if (existsSync(principal)) arquivos.push(principal);
  const pasta = join(c.modulos, gemeo);
  if (existsSync(pasta) && statSync(pasta).isDirectory()) {
    const visitar = (dir) => {
      for (const nome of readdirSync(dir).sort()) {
        const caminho = join(dir, nome);
        if (statSync(caminho).isDirectory()) visitar(caminho);
        else if (nome.endsWith('.js') && !nome.endsWith('.test.js')) arquivos.push(caminho);
      }
    };
    visitar(pasta);
  }
  return arquivos;
}

export async function analisarComEslint(arquivos, cwd) {
  const [{ ESLint }, { default: js }, { default: globals }] = await Promise.all([import('eslint'), import('@eslint/js'), import('globals')]);
  const eslint = new ESLint({
    cwd,
    overrideConfigFile: true,
    overrideConfig: [
      js.configs.recommended,
      {
        languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
        rules: { complexity: ['warn', { max: 0 }] },
      },
    ],
  });
  const resultados = await eslint.lintFiles(arquivos);
  const complexidades = [];
  let avisos = 0;
  for (const resultado of resultados) {
    for (const mensagem of resultado.messages) {
      const achado = mensagem.ruleId === 'complexity' ? /complexity of (\d+)/.exec(mensagem.message) : null;
      if (achado) complexidades.push(Number(achado[1]));
      else avisos += 1;
    }
  }
  return { complexidades, avisos };
}

export function duplicacao(arquivos) {
  if (arquivos.length === 0) return 0;
  if (!existsSync(PACOTE_JSCPD)) throw new Error('jscpd não instalado: rode npm install');
  const { bin } = JSON.parse(readFileSync(PACOTE_JSCPD, 'utf8'));
  const script = join(dirname(PACOTE_JSCPD), typeof bin === 'string' ? bin : bin.jscpd);
  const saida = mkdtempSync(join(tmpdir(), 'jscpd-'));
  try {
    const r = spawnSync(process.execPath, [script, '--min-tokens', String(MIN_TOKENS_DUPLICACAO), '--reporters', 'json', '--output', saida, ...arquivos], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`jscpd falhou: ${r.stderr || r.stdout}`);
    const relatorio = JSON.parse(readFileSync(join(saida, 'jscpd-report.json'), 'utf8'));
    return Number(relatorio.statistics?.total?.percentage ?? 0);
  } finally {
    rmSync(saida, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

export async function medirModulo(c, tarefa, { ts = new Date().toISOString(), commit = null } = {}) {
  const arquivos = arquivosDoModulo(c, tarefa.gemeo);
  if (arquivos.length === 0) throw new Error(`não encontrei o código do módulo ${tarefa.gemeo} em jogo/modulos`);
  const sloc = arquivos.reduce((soma, arquivo) => soma + linhasDeCodigo(readFileSync(arquivo, 'utf8')), 0);
  const { complexidades, avisos } = await analisarComEslint(arquivos, c.raiz);
  const media = complexidades.length ? complexidades.reduce((a, b) => a + b, 0) / complexidades.length : 0;
  const linha = {
    ts,
    par: tarefa.par,
    gemeo: tarefa.gemeo,
    tipo: tarefa.tipo,
    condicao: tarefa.condicao,
    commit: commit ?? commitAtual(c.raiz),
    arquivos: arquivos.length,
    sloc,
    funcoes: complexidades.length,
    cc_max: complexidades.length ? Math.max(...complexidades) : 0,
    cc_media: media.toFixed(2),
    cc_acima_10: complexidades.filter((valor) => valor > LIMITE_MCCABE).length,
    avisos_eslint: avisos,
    duplicacao_pct: duplicacao(arquivos).toFixed(2),
  };
  anexarCsv(c.metricas, COLUNAS_METRICAS, linha);
  return linha;
}

export function arquivosForaDoModulo(c, gemeo) {
  const base = git(c.raiz, ['merge-base', 'main', 'HEAD']);
  const medidos = new Set(arquivosDoModulo(c, gemeo).map((a) => relative(c.raiz, a).split(sep).join('/')));
  return arquivosAlterados(c.raiz, base, 'HEAD').filter((f) => f.startsWith('jogo/modulos/') && f.endsWith('.js') && !f.endsWith('.test.js') && f !== 'jogo/modulos/lista.js' && !medidos.has(f) && existsSync(join(c.raiz, f)));
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const [par, gemeo, tipo = 'tarefa'] = process.argv.slice(2);
  if (!par || !gemeo) throw new Error('uso: node ferramentas/metricas.mjs <par> <gemeo> [tarefa|alteracao]');
  const c = caminhos();
  const sorteio = lerCsv(c.sorteio).find((l) => l.par === par);
  const condicao = tipo === 'alteracao' ? 'sem-ia' : sorteio?.gemeo_ia === gemeo ? 'ia' : 'sem-ia';
  console.log(await medirModulo(c, { par, gemeo, tipo, condicao }));
});
