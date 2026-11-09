export function mediana(valores) {
  const ordenados = valores.filter(Number.isFinite).sort((a, b) => a - b);
  if (ordenados.length === 0) return Number.NaN;
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

export function faixa(valores) {
  const finitos = valores.filter(Number.isFinite);
  return {
    n: finitos.length,
    mediana: mediana(finitos),
    minimo: finitos.length > 0 ? Math.min(...finitos) : Number.NaN,
    maximo: finitos.length > 0 ? Math.max(...finitos) : Number.NaN,
  };
}

export const MEDIDAS_DO_PAR = [
  ['minimo', 'minimo', 'tarefa'],
  ['parcela_correcao', 'parcela_correcao', 'tarefa'],
  ['acerto_entrega', 'acerto_entrega', 'tarefa'],
  ['rodadas', 'rodadas', 'tarefa'],
  ['completude', 'completude', 'tarefa'],
  ['defeitos', 'defeitos', 'tarefa'],
  ['sloc', 'sloc', 'tarefa'],
  ['cc_max', 'cc_max', 'tarefa'],
  ['cc_media', 'cc_media', 'tarefa'],
  ['cc_acima_10', 'cc_acima_10', 'tarefa'],
  ['avisos_eslint', 'avisos_eslint', 'tarefa'],
  ['duplicacao_pct', 'duplicacao_pct', 'tarefa'],
  ['interacao_nota', 'interacao_nota', 'tarefa'],
  ['alteracao_minimo', 'minimo', 'alteracao'],
  ['alteracao_t_min', 't_min', 'alteracao'],
  ['alteracao_linhas', 'linhas_modificadas', 'alteracao'],
  ['regressoes', 'regressoes', 'alteracao'],
];

export const COLUNAS_PARES = [
  'posicao', 'par', 'ordem', 'gemeo_ia', 'gemeo_sem_ia', 'incompleto', 't_ia_min', 't_sem_ia_min',
  'razao', 'ganho', 'razao_ajustada', 'ganho_ajustado', 'ganho_esperado', 'ganho_percebido_par', 'ganho_percebido_tempos',
  ...MEDIDAS_DO_PAR.flatMap(([nome]) => [`${nome}_ia`, `${nome}_sem_ia`]),
];

const numeroOuNaN = (valor) => (typeof valor === 'number' ? valor : Number.NaN);

export function ganhoPercebidoDoPar(percepcao, gemeoIa) {
  const percentual = Number(percepcao?.percentual);
  if (!percepcao || !Number.isFinite(percentual)) return Number.NaN;
  return ((percepcao.maisRapido === gemeoIa ? 1 : -1) * percentual) / 100;
}

export function compararPar(sorteio, tarefas, percepcao) {
  const achar = (gemeo, tipo) => tarefas.find((t) => t.par === sorteio.par && t.gemeo === gemeo && t.tipo === tipo) ?? {};
  const gemeos = { ia: sorteio.gemeo_ia, sem_ia: sorteio.gemeo_sem_ia };
  const ia = achar(gemeos.ia, 'tarefa');
  const sem = achar(gemeos.sem_ia, 'tarefa');
  const razao = numeroOuNaN(ia.t_min) / numeroOuNaN(sem.t_min);
  const razaoAjustada = numeroOuNaN(ia.t_min) / numeroOuNaN(ia.estimativa_sem_ia_min) / (numeroOuNaN(sem.t_min) / numeroOuNaN(sem.estimativa_sem_ia_min));
  const linha = {
    posicao: Number(sorteio.posicao),
    par: sorteio.par,
    ordem: sorteio.ordem,
    gemeo_ia: gemeos.ia,
    gemeo_sem_ia: gemeos.sem_ia,
    incompleto: ia.minimo === true || sem.minimo === true,
    t_ia_min: numeroOuNaN(ia.t_min),
    t_sem_ia_min: numeroOuNaN(sem.t_min),
    razao,
    ganho: 1 - razao,
    razao_ajustada: razaoAjustada,
    ganho_ajustado: 1 - razaoAjustada,
    ganho_esperado: 1 - numeroOuNaN(ia.estimativa_com_ia_min) / numeroOuNaN(ia.estimativa_sem_ia_min),
    ganho_percebido_par: ganhoPercebidoDoPar(percepcao, gemeos.ia),
    ganho_percebido_tempos: 1 - numeroOuNaN(ia.percebido_min) / numeroOuNaN(sem.percebido_min),
  };
  for (const [nome, campo, tipo] of MEDIDAS_DO_PAR) {
    for (const [sufixo, gemeo] of Object.entries(gemeos)) linha[`${nome}_${sufixo}`] = achar(gemeo, tipo)[campo];
  }
  return linha;
}

function direcao(pares, campoIa, campoSemIa, aFavor) {
  const validos = pares.map((p) => [p[campoIa], p[campoSemIa]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  return { aFavor: validos.filter(([a, b]) => aFavor(a, b)).length, total: validos.length };
}

function direcoes(pares, paresDaAlteracao) {
  const maior = (a, b) => a > b;
  return {
    h1: direcao(pares, 't_ia_min', 't_sem_ia_min', (a, b) => a < b),
    h2: direcao(pares, 'parcela_correcao_ia', 'parcela_correcao_sem_ia', maior),
    h3: {
      complexidade: direcao(pares, 'cc_media_ia', 'cc_media_sem_ia', maior),
      duplicacao: direcao(pares, 'duplicacao_pct_ia', 'duplicacao_pct_sem_ia', maior),
      alteracao: direcao(paresDaAlteracao, 'alteracao_t_min_ia', 'alteracao_t_min_sem_ia', maior),
    },
  };
}

export function resumirPares(pares) {
  const completos = pares.filter((p) => !p.incompleto);
  const alteracoesCompletas = completos.filter((p) => p.alteracao_minimo_ia !== true && p.alteracao_minimo_sem_ia !== true);
  return {
    razao: faixa(pares.map((p) => p.razao)),
    razaoSemIncompletos: faixa(completos.map((p) => p.razao)),
    razaoAjustada: faixa(pares.map((p) => p.razao_ajustada)),
    ordem: Object.fromEntries(['ia-primeiro', 'ia-depois'].map((ordem) => [ordem, faixa(pares.filter((p) => p.ordem === ordem).map((p) => p.razao))])),
    ...direcoes(pares, pares),
    semIncompletos: direcoes(completos, alteracoesCompletas),
  };
}
