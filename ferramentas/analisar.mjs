import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODELO } from './ia.mjs';
import { concordancia, ultimaAvaliacao } from './interacao.mjs';
import { bateriaDaTarefa, regressoesDaAlteracao } from './lib/analise-bateria.mjs';
import { linhasDaIa, linhasModificadas } from './lib/analise-git.mjs';
import { COLUNAS_PARES, compararPar, resumirPares } from './lib/analise-pares.mjs';
import { esperaDaIa, horariosDaIa, tempoDaTarefa } from './lib/analise-tempos.mjs';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { gravarCsv, lerCsv, numero } from './lib/csv.mjs';
import { lerEstado } from './lib/estado.mjs';
import { existeRef } from './lib/git.mjs';
import { montarRelatorio } from './lib/relatorio.mjs';
import { LIMITE_ALTERACAO_MIN, LIMITE_TAREFA_MIN } from './lib/tarefa.mjs';

export const COLUNAS_TAREFAS = [
  'par', 'posicao', 'gemeo', 'tipo', 'condicao',
  'encerramento', 'minimo', 'te_min', 'tc_min', 't_min', 'parcela_correcao',
  'rodadas', 'itens', 'acerto_entrega', 'requisitos', 'requisitos_atendidos', 'completude',
  'estimativa_sem_ia_min', 'estimativa_com_ia_min', 'percebido_min',
  'espera_min', 'espera_entrega_min', 'espera_correcao_min', 'humano_min', 'respostas_sem_mensagem',
  'prompts', 'respostas', 'interrompidas', 'tokens_entrada', 'tokens_saida', 'tokens_cache_criacao', 'tokens_cache_leitura', 'modelos', 'subagentes',
  'l_ia', 'l_alt', 'taxa_alteracao_manual',
  'sloc', 'funcoes', 'cc_max', 'cc_media', 'cc_acima_10', 'avisos_eslint', 'duplicacao_pct',
  'defeitos', 'interacao_atendidos', 'interacao_aplicaveis', 'interacao_nota',
  'intervalo_dias', 'linhas_adicionadas', 'linhas_removidas', 'linhas_modificadas', 'regressoes',
];

const CAMPOS_DE_METRICAS = ['sloc', 'funcoes', 'cc_max', 'cc_media', 'cc_acima_10', 'avisos_eslint', 'duplicacao_pct'];
const CAMPOS_DO_RESUMO_IA = ['prompts', 'respostas', 'interrompidas', 'tokens_entrada', 'tokens_saida', 'tokens_cache_criacao', 'tokens_cache_leitura', 'subagentes'];

export function carregarDados(c) {
  return {
    sorteio: lerCsv(c.sorteio),
    diario: lerCsv(c.diario),
    avaliacoes: lerCsv(c.avaliacoes),
    eventosIa: lerCsv(c.eventosIa),
    resumoIa: lerCsv(c.resumoIa),
    metricas: lerCsv(c.metricas),
    estimativas: lerCsv(c.estimativas),
    defeitos: lerCsv(join(c.dados, 'defeitos.csv')),
    interacao: lerCsv(c.interacao),
    referenciaClaude: existsSync(c.ambiente) ? JSON.parse(readFileSync(c.ambiente, 'utf8')).claude ?? '' : '',
  };
}

const daTarefa = (linhas, { par, gemeo, tipo }) => linhas.filter((l) => l.par === par && l.gemeo === gemeo && l.tipo === tipo);
const ultimaLinha = (linhas) => linhas.at(-1) ?? {};
const numeros = (linha, campos) => Object.fromEntries(campos.map((campo) => [campo, numero(linha[campo])]));
const porPosicao = (linhas) => [...linhas].sort((a, b) => Number(a.posicao) - Number(b.posicao));
const paresSorteados = (dados) => porPosicao(dados.sorteio.filter((s) => Number(s.posicao) >= 1));

function encerrada(dados, par, gemeo, tipo) {
  return daTarefa(dados.diario, { par, gemeo, tipo }).some((e) => e.evento === 'fim' || e.evento === 'limite');
}

export function pendenciasDoExperimento(dados) {
  const pendencias = [];
  for (const { par, gemeo_ia: gemeoIa, gemeo_sem_ia: gemeoSemIa } of paresSorteados(dados)) {
    for (const gemeo of [gemeoIa, gemeoSemIa]) {
      if (!encerrada(dados, par, gemeo, 'tarefa')) pendencias.push(`${par} ${gemeo}: tarefa não encerrada`);
      if (!encerrada(dados, par, gemeo, 'alteracao')) pendencias.push(`${par} ${gemeo}: alteração não encerrada`);
      if (ultimaAvaliacao(dados.interacao, { avaliador: 'autor', par, gemeo }).length === 0) pendencias.push(`${par} ${gemeo}: avaliação de interação não feita`);
    }
  }
  return pendencias;
}

function tarefasDoExperimento(dados) {
  const lista = [];
  for (const s of porPosicao(dados.sorteio)) {
    const posicao = Number(s.posicao);
    if (posicao === 0) {
      lista.push({ par: s.par, gemeo: s.gemeo_ia, tipo: 'tarefa', posicao });
      continue;
    }
    for (const tipo of ['tarefa', 'alteracao']) {
      for (const gemeo of [s.gemeo_ia, s.gemeo_sem_ia]) lista.push({ par: s.par, gemeo, tipo, posicao });
    }
  }
  return lista;
}

function dadosDaTarefa(dados, { par, gemeo }, eventos) {
  const estimativa = dados.estimativas.find((e) => e.par === par && e.gemeo === gemeo) ?? {};
  const avaliacao = ultimaAvaliacao(dados.interacao, { avaliador: 'autor', par, gemeo });
  const atendidos = avaliacao.filter((l) => l.resultado === 'sim').length;
  return {
    estimativa_sem_ia_min: numero(estimativa.esperado_sem_ia),
    estimativa_com_ia_min: numero(estimativa.esperado_com_ia),
    percebido_min: numero(eventos.find((e) => e.evento === 'percepcao-tempo')?.valor),
    defeitos: dados.defeitos.filter((d) => d.par === par && d.gemeo === gemeo).length,
    interacao_atendidos: avaliacao.length > 0 ? atendidos : Number.NaN,
    interacao_aplicaveis: avaliacao.length > 0 ? avaliacao.length : Number.NaN,
    interacao_nota: avaliacao.length > 0 ? atendidos / avaliacao.length : Number.NaN,
  };
}

function usoDaIa(c, dados, linha, eventos, fim) {
  const { par, gemeo } = linha;
  const limiteMin = linha.encerramento === 'limite' ? linha.t_min : Number.POSITIVE_INFINITY;
  const espera = esperaDaIa(daTarefa(dados.eventosIa, linha), eventos, horariosDaIa(join(c.transcricoes, `${par}-${gemeo}`)), { limiteMin });
  const resumo = ultimaLinha(daTarefa(dados.resumoIa, linha));
  const linhas = fim?.commit && existeRef(c.raiz, `inicio-${par}`) ? linhasDaIa(c.raiz, { de: `inicio-${par}`, ate: fim.commit, gemeo }) : { lIa: Number.NaN, lAlt: Number.NaN };
  return {
    espera_min: espera.espera,
    espera_entrega_min: espera.esperaAteEntrega,
    espera_correcao_min: espera.esperaNaCorrecao,
    humano_min: linha.t_min - espera.espera,
    respostas_sem_mensagem: espera.semMensagem,
    ...numeros(resumo, CAMPOS_DO_RESUMO_IA),
    modelos: resumo.modelos ?? '',
    l_ia: linhas.lIa,
    l_alt: linhas.lAlt,
    taxa_alteracao_manual: linhas.lIa > 0 ? linhas.lAlt / linhas.lIa : Number.NaN,
  };
}

function dadosDaAlteracao(c, dados, { par, gemeo }, eventos, fim) {
  const linhas = fim?.commit && existeRef(c.raiz, `fim-${par}`) ? linhasModificadas(c.raiz, { de: `fim-${par}`, ate: fim.commit, gemeo }) : { adicionadas: Number.NaN, removidas: Number.NaN };
  const avaliada = dados.avaliacoes.some((a) => a.par === par && a.gemeo === gemeo && a.tipo === 'alteracao' && Number(a.rodada) === 1);
  return {
    intervalo_dias: numero(eventos.find((e) => e.evento === 'inicio')?.valor),
    linhas_adicionadas: linhas.adicionadas,
    linhas_removidas: linhas.removidas,
    linhas_modificadas: linhas.adicionadas + linhas.removidas,
    regressoes: avaliada ? regressoesDaAlteracao(dados.avaliacoes, { par, gemeo }).length : Number.NaN,
  };
}

export function analisarTarefa(c, dados, { par, gemeo, tipo, posicao }) {
  const sorteio = dados.sorteio.find((s) => s.par === par);
  const condicao = tipo === 'tarefa' && sorteio.gemeo_ia === gemeo ? 'ia' : 'sem-ia';
  const eventos = daTarefa(dados.diario, { par, gemeo, tipo });
  const tempo = tempoDaTarefa(eventos, tipo === 'alteracao' ? LIMITE_ALTERACAO_MIN : LIMITE_TAREFA_MIN);
  if (tempo.encerramento === 'aberta') return { par, posicao, gemeo, tipo, condicao, encerramento: tempo.encerramento, minimo: false };
  const bateria = bateriaDaTarefa(dados.avaliacoes, { par, gemeo, tipo });
  const fim = eventos.find((e) => e.evento === 'fim' || e.evento === 'limite');
  const linha = {
    par,
    posicao,
    gemeo,
    tipo,
    condicao,
    encerramento: tempo.encerramento,
    minimo: tempo.minimo,
    te_min: tempo.te,
    tc_min: tempo.tc,
    t_min: tempo.t,
    parcela_correcao: tempo.tc / tempo.t,
    rodadas: bateria.rodadas,
    itens: bateria.itens,
    acerto_entrega: bateria.acertoNaEntrega,
    requisitos: bateria.requisitos,
    requisitos_atendidos: bateria.requisitosAtendidos,
    completude: bateria.completude,
    ...numeros(ultimaLinha(daTarefa(dados.metricas, { par, gemeo, tipo })), CAMPOS_DE_METRICAS),
  };
  if (tipo === 'tarefa') Object.assign(linha, dadosDaTarefa(dados, linha, eventos));
  if (condicao === 'ia') Object.assign(linha, usoDaIa(c, dados, linha, eventos, fim));
  if (tipo === 'alteracao') Object.assign(linha, dadosDaAlteracao(c, dados, linha, eventos, fim));
  return linha;
}

function percepcaoDoPar(dados, par) {
  const evento = dados.diario.find((e) => e.par === par && e.tipo === 'tarefa' && e.evento === 'percepcao-par');
  if (!evento) return null;
  return { maisRapido: /mais_rapido=(\S+)/.exec(evento.detalhe ?? '')?.[1] ?? '', percentual: numero(evento.valor) };
}

function lerAmbiente(detalhe) {
  try {
    return JSON.parse(detalhe);
  } catch {
    return null;
  }
}

export function verificar(dados, tarefas) {
  const avisos = [];
  const versoes = [...new Set(dados.eventosIa.filter((e) => e.evento === 'sessao' && e.detalhe).map((e) => e.detalhe))];
  if (versoes.length > 1) avisos.push(`O Claude Code teve versões diferentes entre as sessões: ${versoes.join(', ')}. Confira se o desvio está registrado.`);
  const foraDaReferencia = dados.referenciaClaude ? versoes.filter((v) => v !== dados.referenciaClaude) : [];
  if (foraDaReferencia.length > 0) avisos.push(`Versão do Claude Code diferente da referência (${dados.referenciaClaude}): ${foraDaReferencia.join(', ')}.`);
  for (const t of tarefas) {
    const outros = String(t.modelos ?? '').split(/\s+/).filter((m) => m && m !== MODELO);
    if (outros.length > 0) avisos.push(`Modelos além de ${MODELO} em ${t.par} ${t.gemeo}: ${outros.join(', ')}.`);
    if (t.respostas_sem_mensagem > 0) avisos.push(`Respostas interrompidas sem mensagem da IA em ${t.par} ${t.gemeo}: ${t.respostas_sem_mensagem} (espera contada como zero).`);
    if (t.subagentes > 0) avisos.push(`Subagentes usados em ${t.par} ${t.gemeo}: ${t.subagentes}.`);
  }
  for (const e of dados.diario) {
    const tarefa = `${e.par} ${e.gemeo}${e.tipo === 'alteracao' ? ' (alteração)' : ''}`;
    if (e.evento === 'auditoria-sem-ia' && numero(e.valor) > 0) avisos.push(`Sessões do Claude Code durante a tarefa sem IA ${tarefa}: ${e.valor} (${e.detalhe}).`);
    if (e.evento === 'erro-ganchos') avisos.push(`Erros dos ganchos do Claude Code em ${tarefa}: ${e.valor}.`);
    if (e.evento === 'erro-metricas') avisos.push(`Erro nas métricas de ${tarefa}: ${e.detalhe}.`);
    if (e.evento === 'aviso-metricas') avisos.push(`Arquivos do módulo fora do padrão de nomes em ${tarefa}: ${e.detalhe}.`);
  }
  const ambientes = dados.diario.filter((e) => e.evento === 'inicio').map((e) => lerAmbiente(e.detalhe)).filter(Boolean);
  for (const [campo, nome] of [['node', 'Node.js'], ['git', 'git'], ['sistema', 'sistema operacional']]) {
    const valores = [...new Set(ambientes.map((a) => a[campo]).filter(Boolean))];
    if (valores.length > 1) avisos.push(`Versões do ${nome} diferentes entre as tarefas: ${valores.join(', ')}.`);
  }
  return avisos;
}

function paraCsv(linha) {
  return Object.fromEntries(Object.entries(linha).map(([chave, valor]) => {
    if (typeof valor === 'number') return [chave, Number.isFinite(valor) ? Number(valor.toFixed(4)) : ''];
    if (typeof valor === 'boolean') return [chave, valor ? 'sim' : 'nao'];
    return [chave, valor ?? ''];
  }));
}

export function analisar(c, { parcial = false, agora = new Date() } = {}) {
  if (lerEstado(c.estado)) throw new Error('há uma tarefa em andamento; encerre antes de analisar');
  const dados = carregarDados(c);
  if (dados.sorteio.length === 0) throw new Error('o sorteio ainda não foi feito (falta dados/sorteio.csv)');
  const pendencias = pendenciasDoExperimento(dados);
  if (pendencias.length > 0 && !parcial) {
    throw new Error(`o experimento ainda não terminou: ${pendencias.join('; ')}. A análise parcial (--parcial) mostra os tempos: não use antes da última tarefa, porque eles atrapalham as respostas de percepção`);
  }
  const tarefas = tarefasDoExperimento(dados).map((t) => analisarTarefa(c, dados, t));
  const pares = paresSorteados(dados).map((s) => compararPar(s, tarefas, percepcaoDoPar(dados, s.par)));
  const resultado = {
    geradoEm: agora.toISOString(),
    parcial: pendencias.length > 0,
    pendencias,
    tarefas,
    pares,
    resumo: resumirPares(pares),
    verificacoes: verificar(dados, tarefas),
    concordancia: concordancia(dados.interacao),
  };
  const pasta = join(c.dados, 'analise');
  mkdirSync(pasta, { recursive: true });
  gravarCsv(join(pasta, 'tarefas.csv'), COLUNAS_TAREFAS, tarefas.map(paraCsv));
  gravarCsv(join(pasta, 'pares.csv'), COLUNAS_PARES, pares.map(paraCsv));
  writeFileSync(join(pasta, 'resumo.md'), montarRelatorio(resultado), 'utf8');
  return { ...resultado, pasta };
}

if (ehPrincipal(import.meta.url)) executarCli(() => {
  const { pasta, pendencias, verificacoes } = analisar(caminhos(), { parcial: process.argv.includes('--parcial') });
  console.log(`Análise gravada em ${pasta} (tarefas.csv, pares.csv e resumo.md).`);
  if (pendencias.length > 0) console.log(`PARCIAL: ${pendencias.length} pendência(s).`);
  if (verificacoes.length > 0) console.log(`${verificacoes.length} aviso(s) nas verificações.`);
});
