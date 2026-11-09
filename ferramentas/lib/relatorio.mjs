const ORDENS = { 'ia-primeiro': 'IA primeiro', 'ia-depois': 'IA depois' };
const ehNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);

export function numeroBr(valor, casas = 1) {
  return ehNumero(valor) ? valor.toFixed(casas).replace('.', ',') : '—';
}

export function percentualBr(fracao, casas = 1) {
  return ehNumero(fracao) ? `${numeroBr(fracao * 100, casas)}%` : '—';
}

export function minutosBr(valor, minimo = false) {
  const texto = numeroBr(valor, 1);
  return minimo === true && texto !== '—' ? `≥${texto}` : texto;
}

const inteiroBr = (valor) => numeroBr(valor, 0);
const lista = (itens) => itens.map((item) => `- ${item}`).join('\n');
const faixaBr = ({ n, mediana, minimo, maximo }) => (n === 0 ? '—' : `${numeroBr(mediana, 2)} (mín. ${numeroBr(minimo, 2)}; máx. ${numeroBr(maximo, 2)})`);
const contagemBr = ({ aFavor, total }) => `${aFavor} de ${total} ${total === 1 ? 'par' : 'pares'}`;
const hipoteseBr = (texto, todos, semIncompletos) => `${texto}: ${contagemBr(todos)}; sem os pares incompletos: ${contagemBr(semIncompletos)}.`;

function tabela(cabecalho, linhas) {
  return [`| ${cabecalho.join(' | ')} |`, `|${cabecalho.map(() => '---').join('|')}|`, ...linhas.map((l) => `| ${l.join(' | ')} |`)].join('\n');
}

const DEFINICOES = [
  'Tempo total (T): tempo ativo do início ao fim da tarefa, sem as pausas; T_e vai até a entrega e T_c da entrega ao fim. A tarefa encerrada pelo limite entra com o limite (120 min; 45 min na alteração), como valor mínimo (≥).',
  'Razão de tempo: R = T com IA ÷ T sem IA; ganho = 1 − R. No ganho ajustado, cada T é antes dividido pela estimativa manual (três pontos) do próprio gêmeo.',
  'Parcela de correção = T_c ÷ T. Acerto na entrega (corretude funcional) = itens aprovados na primeira rodada ÷ itens. Completude funcional = requisitos com todos os testes aprovados na primeira rodada ÷ requisitos.',
  'Espera da IA: do envio do prompt ao fim da resposta, pelos horários dos ganchos; numa resposta interrompida com Esc, até o último registro da IA na transcrição (mensagem ou resultado de ferramenta). Só conta tempo ativo e, na tarefa encerrada pelo limite, para no limite. Trabalho humano = T − espera.',
  'Composição do tempo com IA: espera até a entrega + trabalho humano até a entrega + correção = T.',
  'L_ia: linhas adicionadas nos commits da IA nos arquivos do módulo, sem os testes. L_alt: linhas vindas da IA removidas ou trocadas em commits manuais (git blame). Taxa de alteração manual = L_alt ÷ L_ia.',
  'Ganho esperado = 1 − estimativa com IA ÷ estimativa sem IA, do gêmeo feito com IA. Ganho percebido do par: percentual respondido ao fim do par, negativo quando o gêmeo sem IA foi apontado como o mais rápido. Ganho percebido pelos tempos = 1 − tempo percebido com IA ÷ tempo percebido sem IA.',
  'Alteração: sempre sem IA. Linhas modificadas = adicionadas + removidas nos arquivos do módulo, entre a etiqueta fim-pN e o fim da alteração. Regressão = teste R que passou na última rodada da tarefa original e falhou na primeira rodada da alteração.',
  'Capacidade de interação: nota = critérios atendidos ÷ critérios aplicáveis, na avaliação mais recente do autor, feita depois das duas alterações do par sobre a versão da etiqueta fim-pN (o módulo como foi entregue); o contraste é calculado contra o fundo da sala.',
  'Pares incompletos: R e as hipóteses também são resumidos sem os pares com tarefa encerrada pelo limite; na comparação das alterações, saem também as alterações encerradas pelo limite.',
  'Métricas estáticas: linhas sem brancos e comentários; complexidade ciclomática por função pelo ESLint, comparada ao limite de 10 de McCabe; duplicação pelo jscpd; avisos do conjunto recomendado do ESLint.',
];

export function montarRelatorio({ geradoEm, parcial, pendencias, tarefas, pares, resumo, verificacoes, concordancia }) {
  const tarefa = (par, gemeo, tipo = 'tarefa') => tarefas.find((t) => t.par === par && t.gemeo === gemeo && t.tipo === tipo) ?? {};
  const gemeos = (p) => [['com IA', p.gemeo_ia], ['sem IA', p.gemeo_sem_ia]];
  const partes = ['# Resultados do experimento', '', `Gerado em ${geradoEm} por \`node ferramentas/analisar.mjs\`. Valores com "≥" vêm de tarefas encerradas pelo limite de tempo e são mínimos; "—" é dado que falta.`];
  if (parcial) partes.push('', '**PARCIAL:** o experimento ainda não terminou. Pendências:', '', lista(pendencias));

  partes.push('', '## Tempo (Q1 e H1)', '', tabela(
    ['Par', 'Posição', 'Ordem', 'Com IA (min)', 'Sem IA (min)', 'R', 'Ganho', 'Ganho ajustado', 'Limite'],
    pares.map((p) => [p.par, p.posicao, ORDENS[p.ordem] ?? p.ordem, minutosBr(p.t_ia_min, p.minimo_ia), minutosBr(p.t_sem_ia_min, p.minimo_sem_ia), numeroBr(p.razao, 2), percentualBr(p.ganho), percentualBr(p.ganho_ajustado), p.incompleto ? 'sim' : 'não']),
  ), '', lista([
    `Mediana de R: ${faixaBr(resumo.razao)}.`,
    `Sem os pares com tarefa encerrada pelo limite: ${faixaBr(resumo.razaoSemIncompletos)}.`,
    `R ajustado pela estimativa: ${faixaBr(resumo.razaoAjustada)}.`,
    hipoteseBr('H1, tempo com IA menor que sem IA', resumo.h1, resumo.semIncompletos.h1),
    'Limite = "sim": algum gêmeo do par foi encerrado pelo limite de tempo, e o R desse par usa um tempo mínimo.',
  ]));

  partes.push('', '## Composição do tempo com IA', '', tabela(
    ['Par', 'Gêmeo com IA', 'Espera até a entrega (min)', 'Trabalho humano até a entrega (min)', 'Correção (min)', 'Total (min)', 'Espera total (min)'],
    pares.map((p) => {
      const t = tarefa(p.par, p.gemeo_ia);
      return [p.par, p.gemeo_ia, minutosBr(t.espera_entrega_min), minutosBr(t.te_min - t.espera_entrega_min), minutosBr(t.tc_min, t.minimo), minutosBr(t.t_min, t.minimo), minutosBr(t.espera_min)];
    }),
  ));

  partes.push('', '## Retrabalho (Q2 e H2)', '', tabela(
    ['Par', 'Correção com IA', 'Correção sem IA', 'Rodadas com IA', 'Rodadas sem IA', 'Acerto na entrega com IA', 'Acerto na entrega sem IA'],
    pares.map((p) => [p.par, percentualBr(p.parcela_correcao_ia), percentualBr(p.parcela_correcao_sem_ia), inteiroBr(p.rodadas_ia), inteiroBr(p.rodadas_sem_ia), percentualBr(p.acerto_entrega_ia), percentualBr(p.acerto_entrega_sem_ia)]),
  ), '', lista([hipoteseBr('H2, parcela de correção maior com IA', resumo.h2, resumo.semIncompletos.h2)]));

  partes.push('', '## Qualidade (Q3 e H3)', '', '### Adequação funcional', '', tabela(
    ['Par', 'Completude com IA', 'Completude sem IA', 'Corretude com IA', 'Corretude sem IA', 'Defeitos com IA', 'Defeitos sem IA'],
    pares.map((p) => [p.par, percentualBr(p.completude_ia), percentualBr(p.completude_sem_ia), percentualBr(p.acerto_entrega_ia), percentualBr(p.acerto_entrega_sem_ia), inteiroBr(p.defeitos_ia), inteiroBr(p.defeitos_sem_ia)]),
  ));
  partes.push('', '### Métricas estáticas', '', tabela(
    ['Par', 'Condição', 'Gêmeo', 'Linhas', 'Funções', 'CC máx.', 'CC média', 'Funções com CC > 10', 'Avisos', 'Duplicação'],
    pares.flatMap((p) => gemeos(p).map(([condicao, gemeo]) => {
      const t = tarefa(p.par, gemeo);
      return [p.par, condicao, gemeo, inteiroBr(t.sloc), inteiroBr(t.funcoes), inteiroBr(t.cc_max), numeroBr(t.cc_media, 2), inteiroBr(t.cc_acima_10), inteiroBr(t.avisos_eslint), ehNumero(t.duplicacao_pct) ? `${numeroBr(t.duplicacao_pct, 1)}%` : '—'];
    })),
  ));
  partes.push('', '### Tarefa de alteração (sempre sem IA)', '', tabela(
    ['Par', 'Gêmeo', 'Gêmeo feito', 'Intervalo (dias)', 'Tempo (min)', 'Linhas modificadas', 'Regressões'],
    pares.flatMap((p) => gemeos(p).map(([condicao, gemeo]) => {
      const t = tarefa(p.par, gemeo, 'alteracao');
      return [p.par, gemeo, condicao, numeroBr(t.intervalo_dias, 1), minutosBr(t.t_min, t.minimo), inteiroBr(t.linhas_modificadas), inteiroBr(t.regressoes)];
    })),
  ));
  partes.push('', '### Capacidade de interação', '', tabela(
    ['Par', 'Gêmeo', 'Condição', 'Atendidos', 'Aplicáveis', 'Nota'],
    pares.flatMap((p) => gemeos(p).map(([condicao, gemeo]) => {
      const t = tarefa(p.par, gemeo);
      return [p.par, gemeo, condicao, inteiroBr(t.interacao_atendidos), inteiroBr(t.interacao_aplicaveis), percentualBr(t.interacao_nota)];
    })),
  ), '', lista([
    concordancia ? `Concordância com o segundo avaliador: ${concordancia.iguais} de ${concordancia.comparados} critérios (${percentualBr(concordancia.proporcao)}).` : 'Sem segundo avaliador: a concordância não foi calculada.',
    hipoteseBr('H3, complexidade média maior com IA', resumo.h3.complexidade, resumo.semIncompletos.h3.complexidade),
    hipoteseBr('H3, duplicação maior com IA', resumo.h3.duplicacao, resumo.semIncompletos.h3.duplicacao),
    hipoteseBr('H3, alteração mais lenta no gêmeo feito com IA', resumo.h3.alteracao, resumo.semIncompletos.h3.alteracao),
  ]));

  partes.push('', '## Expectativa, percepção e medição', '', tabela(
    ['Par', 'Ganho esperado', 'Ganho percebido (resposta do par)', 'Ganho percebido (tempos)', 'Ganho medido'],
    pares.map((p) => [p.par, percentualBr(p.ganho_esperado), percentualBr(p.ganho_percebido_par), percentualBr(p.ganho_percebido_tempos), percentualBr(p.ganho)]),
  ));

  partes.push('', '## Uso da IA', '', tabela(
    ['Par', 'Gêmeo', 'Prompts', 'Respostas', 'Interrompidas', 'Tokens de entrada', 'Tokens de saída', 'Cache (criação)', 'Cache (leitura)', 'L_ia', 'L_alt', 'Taxa de alteração manual', 'Modelos', 'Subagentes'],
    pares.map((p) => {
      const t = tarefa(p.par, p.gemeo_ia);
      return [p.par, p.gemeo_ia, inteiroBr(t.prompts), inteiroBr(t.respostas), inteiroBr(t.interrompidas), inteiroBr(t.tokens_entrada), inteiroBr(t.tokens_saida), inteiroBr(t.tokens_cache_criacao), inteiroBr(t.tokens_cache_leitura), inteiroBr(t.l_ia), inteiroBr(t.l_alt), percentualBr(t.taxa_alteracao_manual), t.modelos || '—', inteiroBr(t.subagentes)];
    }),
  ));

  partes.push('', '## Efeito de ordem', '', tabela(
    ['Ordem', 'Pares', 'Mediana de R'],
    Object.entries(ORDENS).map(([chave, nome]) => [nome, resumo.ordem[chave].n, numeroBr(resumo.ordem[chave].mediana, 2)]),
  ), '', 'Com três pares, a comparação só descreve: o efeito de ordem não é medido à parte (desvio de 08/11/2026). Cada resultado aparece com a posição e a ordem em que foi obtido.');

  partes.push('', '## Verificações', '', verificacoes.length > 0 ? lista(verificacoes) : 'Nenhum problema encontrado.');
  partes.push('', '## Definições', '', lista(DEFINICOES), '');
  return partes.join('\n');
}
