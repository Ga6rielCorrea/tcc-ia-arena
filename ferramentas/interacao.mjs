import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { contraste, coresDaBase, coresNoCodigo, formatarContraste } from './lib/contraste.mjs';
import { anexarCsv, lerCsv } from './lib/csv.mjs';
import { existeRef, exportarPasta, git } from './lib/git.mjs';
import { criarPerguntador, perguntarOpcao, perguntarTexto } from './lib/pergunta.mjs';
import { linhaDoSorteio, tarefaConcluida } from './lib/tarefa.mjs';
import { arquivosDoModulo } from './metricas.mjs';
import { buscarGemeo } from './pares.mjs';
import { criarServidor } from './servidor.mjs';

export const COLUNAS_INTERACAO = ['ts', 'avaliador', 'par', 'gemeo', 'condicao', 'versao', 'criterio', 'resultado', 'evidencia'];
export const PORTA_PADRAO = 8081;
const TITULO_DA_SECAO = '## Cuidados de interação';

export function criteriosDaEspecificacao(texto) {
  const linhas = texto.split(/\r?\n/);
  const inicio = linhas.findIndex((l) => l.trim() === TITULO_DA_SECAO);
  if (inicio < 0) return [];
  const criterios = [];
  for (const linha of linhas.slice(inicio + 1)) {
    if (linha.startsWith('## ')) break;
    const achado = /^- \*\*(C[1-6])\*\* — (.+)$/.exec(linha.trim());
    if (achado) criterios.push({ criterio: achado[1], texto: achado[2].trim() });
  }
  return criterios;
}

export function ultimaAvaliacao(linhas, { avaliador, par, gemeo }) {
  const doModulo = linhas.filter((l) => l.avaliador === avaliador && l.par === par && l.gemeo === gemeo);
  if (doModulo.length === 0) return [];
  const ultima = doModulo.map((l) => l.ts).sort().at(-1);
  return doModulo.filter((l) => l.ts === ultima);
}

export function concordancia(linhas, principal = 'autor') {
  const outros = [...new Set(linhas.map((l) => l.avaliador))].filter((a) => a !== principal);
  const modulos = [...new Map(linhas.filter((l) => l.avaliador === principal).map((l) => [`${l.par}/${l.gemeo}`, { par: l.par, gemeo: l.gemeo }])).values()];
  let comparados = 0;
  let iguais = 0;
  for (const outro of outros) {
    for (const { par, gemeo } of modulos) {
      const respostas = new Map(ultimaAvaliacao(linhas, { avaliador: outro, par, gemeo }).map((l) => [l.criterio, l.resultado]));
      for (const l of ultimaAvaliacao(linhas, { avaliador: principal, par, gemeo })) {
        if (!respostas.has(l.criterio)) continue;
        comparados += 1;
        if (respostas.get(l.criterio) === l.resultado) iguais += 1;
      }
    }
  }
  return comparados === 0 ? null : { comparados, iguais, proporcao: iguais / comparados };
}

export function prepararAvaliacao(c, { par, gemeo, avaliador = 'autor', refazer = false }) {
  const { piloto, gemeos } = buscarGemeo(par, gemeo);
  const sorteio = linhaDoSorteio(c, par);
  if (!tarefaConcluida(c, par, gemeo)) throw new Error(`a tarefa ${par} ${gemeo} ainda não foi encerrada`);
  if (!existeRef(c.raiz, `fim-${par}`)) throw new Error(`o par ${par} ainda não foi integrado (falta a etiqueta fim-${par})`);
  const semAlteracao = piloto ? [] : gemeos.filter((g) => !tarefaConcluida(c, par, g, 'alteracao'));
  if (semAlteracao.length > 0) throw new Error(`avalie a interação depois das duas alterações do par ${par} (falta: ${semAlteracao.join(', ')})`);
  if (!refazer && ultimaAvaliacao(lerCsv(c.interacao), { avaliador, par, gemeo }).length > 0) throw new Error(`${par} ${gemeo} já foi avaliado por ${avaliador}; para refazer use --refazer`);
  const arquivo = join(c.especificacoes, `${par}-${gemeo}.md`);
  if (!existsSync(arquivo)) throw new Error(`não encontrei ${arquivo}`);
  const criterios = criteriosDaEspecificacao(readFileSync(arquivo, 'utf8'));
  if (criterios.length === 0) throw new Error(`a especificação ${par}-${gemeo} não tem cuidados de interação`);
  return { condicao: sorteio.gemeo_ia === gemeo ? 'ia' : 'sem-ia', versao: git(c.raiz, ['rev-parse', `fim-${par}^{commit}`]), criterios };
}

export function contrastesDoModulo(pastaJogo, gemeo) {
  const desenho = join(pastaJogo, 'nucleo', 'desenho.js');
  const base = existsSync(desenho) ? coresDaBase(readFileSync(desenho, 'utf8')) : {};
  if (!base.fundo) throw new Error('não encontrei a cor de fundo da base (jogo/nucleo/desenho.js)');
  const fonte = arquivosDoModulo({ modulos: join(pastaJogo, 'modulos') }, gemeo).map((arquivo) => readFileSync(arquivo, 'utf8')).join('\n');
  return { fundo: base.fundo, cores: coresNoCodigo(fonte, base).map(({ origem, cor }) => ({ origem, contraste: contraste(cor, base.fundo) })) };
}

function calculoDoContraste(pastaJogo, gemeo, saida) {
  const { fundo, cores } = contrastesDoModulo(pastaJogo, gemeo);
  saida.write(`  Cores no código do módulo e contraste com o fundo ${fundo} (texto: 4,5:1; gráfico: 3:1):\n`);
  if (cores.length === 0) saida.write('    nenhuma cor encontrada no código do módulo\n');
  for (const { origem, contraste: valor } of cores) saida.write(`    ${origem}: ${formatarContraste(valor)}\n`);
  const lista = cores.map(({ origem, contraste: valor }) => `${origem} ${formatarContraste(valor)}`).join(', ');
  return `; contraste com o fundo ${fundo}: ${lista || 'nenhuma cor no código do módulo'}`;
}

export async function avaliarInteracao(c, { par, gemeo, avaliador = 'autor', refazer = false, perguntador, ts = new Date().toISOString(), pastaJogo = null, saida = process.stdout }) {
  const { condicao, versao, criterios } = prepararAvaliacao(c, { par, gemeo, avaliador, refazer });
  const respostas = [];
  for (const { criterio, texto } of criterios) {
    saida.write(`\n${criterio} — ${texto}\n`);
    const calculo = criterio === 'C4' && pastaJogo ? calculoDoContraste(pastaJogo, gemeo, saida) : '';
    const atende = await perguntarOpcao(perguntador, 'Atende? (s/n): ', ['s', 'n'], { saida });
    const evidencia = await perguntarTexto(perguntador, 'Evidência (arquivo da captura de tela ou observação curta): ', { saida });
    respostas.push({ criterio, resultado: atende === 's' ? 'sim' : 'nao', evidencia: `${evidencia}${calculo}` });
  }
  for (const resposta of respostas) anexarCsv(c.interacao, COLUNAS_INTERACAO, { ts, avaliador, par, gemeo, condicao, versao, ...resposta });
  return { condicao, versao, respostas };
}

export async function servirVersao(raiz, versao, { porta = PORTA_PADRAO } = {}) {
  const pasta = mkdtempSync(join(tmpdir(), 'tcc-interacao-'));
  const apagar = () => rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  try {
    exportarPasta(raiz, versao, 'jogo', pasta);
    const pastaJogo = join(pasta, 'jogo');
    const servidor = criarServidor(pastaJogo);
    await new Promise((resolve, reject) => {
      servidor.once('error', (erro) => reject(erro.code === 'EADDRINUSE' ? new Error(`a porta ${porta} está ocupada; use PORTA_AVALIACAO=<outra>`) : erro));
      servidor.listen(porta, resolve);
    });
    const fechar = () => new Promise((resolve) => {
      servidor.closeAllConnections();
      servidor.close(() => {
        apagar();
        resolve();
      });
    });
    return { pastaJogo, porta: servidor.address().port, fechar };
  } catch (erro) {
    apagar();
    throw erro;
  }
}

function valorDaOpcao(args, nome) {
  const i = args.indexOf(nome);
  if (i < 0) return null;
  const valor = args[i + 1];
  if (!valor || valor.startsWith('--')) throw new Error(`falta o valor de ${nome}`);
  return valor;
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const args = process.argv.slice(2);
  if (args[0] === 'contraste') {
    if (!args[1] || !args[2]) throw new Error('uso: node ferramentas/interacao.mjs contraste <cor> <cor do fundo>');
    const valor = contraste(args[1], args[2]);
    console.log(`Contraste: ${formatarContraste(valor)} (texto, mínimo 4,5:1: ${valor >= 4.5 ? 'atende' : 'não atende'}; gráfico, mínimo 3:1: ${valor >= 3 ? 'atende' : 'não atende'})`);
    return;
  }
  const [par, gemeo] = args;
  if (!par || !gemeo || par.startsWith('--') || gemeo.startsWith('--')) throw new Error('uso: node ferramentas/interacao.mjs <par> <gemeo> [--avaliador <nome>] [--refazer] | contraste <cor> <cor do fundo>');
  const avaliador = valorDaOpcao(args, '--avaliador') ?? 'autor';
  const refazer = args.includes('--refazer');
  const c = caminhos();
  const { versao } = prepararAvaliacao(c, { par, gemeo, avaliador, refazer });
  const servido = await servirVersao(c.raiz, versao, { porta: Number(process.env.PORTA_AVALIACAO ?? PORTA_PADRAO) });
  const perguntador = criarPerguntador();
  try {
    console.log(`O jogo como estava no fim do par (${versao.slice(0, 7)}), antes das alterações:`);
    console.log(`  http://localhost:${servido.porta}/?modulo=${gemeo}  (com os outros módulos)`);
    console.log(`  http://localhost:${servido.porta}/?sozinho=${gemeo}  (só este módulo)`);
    await avaliarInteracao(c, { par, gemeo, avaliador, refazer, perguntador, pastaJogo: servido.pastaJogo });
    console.log('\nAvaliação gravada em dados/interacao.csv.');
    console.log(`Se achou algum defeito (algo que não funciona), registre: node ferramentas/registro.mjs defeito ${par} ${gemeo} interacao <descrição>`);
  } finally {
    perguntador.fechar();
    await servido.fechar();
  }
});
