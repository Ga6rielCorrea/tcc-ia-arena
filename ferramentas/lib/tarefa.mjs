import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { arquivosForaDoModulo, medirModulo } from '../metricas.mjs';
import { buscarGemeo } from '../pares.mjs';
import { copiarTranscricoes, registrarResumoIa, sessoesNoIntervalo } from '../transcricoes.mjs';
import { commitarPendencias } from './commits.mjs';
import { anexarCsv, lerCsv } from './csv.mjs';
import { apagarEstado, gravarEstado, lerEstado } from './estado.mjs';
import { commitAtual, criarRamo, existeRef, temMudancas } from './git.mjs';
import { perguntarNumero, perguntarOpcao } from './pergunta.mjs';
import { tempoAtivo } from './tempo.mjs';

export const COLUNAS_DIARIO = ['ts', 'par', 'gemeo', 'tipo', 'condicao', 'evento', 'valor', 'commit', 'detalhe'];
export const LIMITE_TAREFA_MIN = 120;
export const LIMITE_ALTERACAO_MIN = 45;
export const INTERVALO_MINIMO_ALTERACAO_DIAS = 5;

export function registrarEvento(c, estado, evento, { ts, valor = '', commit = '', detalhe = '' }) {
  anexarCsv(c.diario, COLUNAS_DIARIO, { ts, par: estado.par, gemeo: estado.gemeo, tipo: estado.tipo, condicao: estado.condicao, evento, valor, commit, detalhe });
}

export function eventosDaTarefa(c, par, gemeo, tipo) {
  return lerCsv(c.diario).filter((e) => e.par === par && e.gemeo === gemeo && e.tipo === tipo);
}

export function linhaDoSorteio(c, par) {
  const tabela = lerCsv(c.sorteio);
  if (tabela.length === 0) throw new Error('o sorteio ainda não foi feito (falta dados/sorteio.csv)');
  const linha = tabela.find((l) => l.par === par);
  if (!linha) throw new Error(`o par ${par} não foi sorteado; os pares do experimento são ${tabela.map((l) => l.par).join(', ')}`);
  return linha;
}

export function tarefaConcluida(c, par, gemeo, tipo = 'tarefa') {
  return eventosDaTarefa(c, par, gemeo, tipo).some((e) => e.evento === 'fim' || e.evento === 'limite');
}

export function exigirEstado(c) {
  const estado = lerEstado(c.estado);
  if (!estado) throw new Error('nenhuma tarefa em andamento');
  return estado;
}

export function iniciarTarefa(c, { par, gemeo, ts, ambiente = '' }) {
  if (lerEstado(c.estado)) throw new Error('já existe uma tarefa em andamento (veja: node ferramentas/registro.mjs status)');
  const { irmao, piloto } = buscarGemeo(par, gemeo);
  const sorteio = linhaDoSorteio(c, par);
  if (piloto && gemeo !== sorteio.gemeo_ia) throw new Error(`no piloto só o gêmeo com IA (${sorteio.gemeo_ia}) é feito`);
  if (tarefaConcluida(c, par, gemeo)) throw new Error(`a tarefa ${par} ${gemeo} já foi encerrada`);
  if (sorteio.primeiro !== gemeo && !tarefaConcluida(c, par, irmao)) throw new Error(`pela ordem sorteada, o par ${par} começa por ${sorteio.primeiro}`);
  if (temMudancas(c.raiz, 'jogo')) throw new Error('há mudanças não commitadas em jogo/; resolva antes (nada pode passar de um gêmeo para o outro)');
  const ponto = `inicio-${par}`;
  if (!existeRef(c.raiz, ponto)) throw new Error(`falta a etiqueta ${ponto} no git`);
  const ramo = `${par}-${gemeo}`;
  if (existeRef(c.raiz, ramo)) throw new Error(`o ramo ${ramo} já existe`);
  criarRamo(c.raiz, ramo, ponto);
  const condicao = sorteio.gemeo_ia === gemeo ? 'ia' : 'sem-ia';
  const estado = {
    par,
    gemeo,
    tipo: 'tarefa',
    condicao,
    ramo,
    limiteMin: LIMITE_TAREFA_MIN,
    inicio: ts,
    pausado: false,
    entregue: false,
    rodadas: 0,
    ultimaRodadaOk: false,
    ultimaRodadaCommit: '',
  };
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'inicio', { ts, detalhe: ambiente });
  return estado;
}

export function pausar(c, { ts }) {
  const estado = exigirEstado(c);
  if (estado.pausado) throw new Error('a tarefa já está pausada');
  estado.pausado = true;
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'pausa', { ts });
  return estado;
}

export function voltar(c, { ts }) {
  const estado = exigirEstado(c);
  if (!estado.pausado) throw new Error('a tarefa não está pausada');
  estado.pausado = false;
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'volta', { ts });
  return estado;
}

export function entregar(c, { ts }) {
  const estado = exigirEstado(c);
  if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: node ferramentas/registro.mjs volta');
  if (estado.entregue) throw new Error('a entrega já foi registrada; agora rode: node ferramentas/avaliar.mjs');
  const { commit } = commitarPendencias(c, estado, 'entrega', { ts });
  estado.entregue = true;
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'entrega', { ts, commit: commit ?? '' });
  return estado;
}

export function situacao(c) {
  const estado = lerEstado(c.estado);
  if (!estado) return 'Nenhuma tarefa em andamento.';
  return [
    `Tarefa: ${estado.par} ${estado.gemeo} (${estado.tipo === 'alteracao' ? 'alteração' : 'tarefa'})`,
    `Condição: ${estado.condicao === 'ia' ? 'COM IA' : 'SEM IA'}`,
    `Situação: ${estado.pausado ? 'pausada' : 'em andamento'}${estado.entregue ? ', entregue' : ''}`,
    `Rodadas de avaliação: ${estado.rodadas}`,
  ].join('\n');
}

export const COLUNAS_DEFEITOS = ['ts', 'par', 'gemeo', 'origem', 'descricao'];
export const ORIGENS_DE_DEFEITO = ['integracao', 'alteracao', 'interacao', 'outro'];

export function registrarDefeito(c, { par, gemeo, origem, descricao, ts }) {
  buscarGemeo(par, gemeo);
  if (!ORIGENS_DE_DEFEITO.includes(origem)) throw new Error(`origem inválida: ${origem} (use ${ORIGENS_DE_DEFEITO.join(', ')})`);
  if (!descricao) throw new Error('descreva o defeito');
  anexarCsv(join(c.dados, 'defeitos.csv'), COLUNAS_DEFEITOS, { ts, par, gemeo, origem, descricao });
}

export function fazerBackup(c, ts) {
  if (!existsSync(c.dados)) return null;
  mkdirSync(c.backup, { recursive: true });
  const destino = join(c.backup, `dados-${ts.replace(/[:.]/g, '-')}`);
  cpSync(c.dados, destino, { recursive: true });
  return destino;
}

export async function encerrarTarefa(c, { ts, perguntador, motivo = 'fim', medir = medirModulo, saida = process.stdout }) {
  const estado = exigirEstado(c);
  if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: node ferramentas/registro.mjs volta');
  if (motivo === 'fim') {
    if (!estado.entregue) throw new Error('registre a entrega antes: node ferramentas/registro.mjs entrega');
    if (!estado.ultimaRodadaOk) throw new Error('a última rodada da bateria não passou inteira; corrija e rode: node ferramentas/avaliar.mjs');
    if (temMudancas(c.raiz, 'jogo')) throw new Error('há mudanças depois da última avaliação; rode a avaliação de novo');
  }
  const { commit: pendente } = commitarPendencias(c, estado, motivo, { ts });
  const commit = pendente ?? commitAtual(c.raiz);
  registrarEvento(c, estado, motivo, { ts, commit });
  if (estado.tipo === 'tarefa') {
    const percebido = await perguntarNumero(perguntador, 'Quanto tempo você acha que esta tarefa levou, em minutos? ', { minimo: 1, saida });
    registrarEvento(c, estado, 'percepcao-tempo', { ts, valor: percebido });
  }
  try {
    await medir(c, estado, { ts, commit });
  } catch (erro) {
    registrarEvento(c, estado, 'erro-metricas', { ts, detalhe: erro.message });
  }
  try {
    const soltos = arquivosForaDoModulo(c, estado.gemeo);
    if (soltos.length > 0) {
      registrarEvento(c, estado, 'aviso-metricas', { ts, valor: soltos.length, detalhe: soltos.join(' ') });
      saida.write(`ATENÇÃO: arquivos do módulo fora do padrão de nomes, não medidos: ${soltos.join(', ')}\n`);
    }
  } catch (erro) {
    registrarEvento(c, estado, 'erro-metricas', { ts, detalhe: erro.message });
  }
  if (estado.condicao === 'ia') {
    registrarResumoIa(c, estado, copiarTranscricoes(c, estado));
    const falhas = errosDeGanchoDesde(c, estado.inicio);
    if (falhas > 0) {
      registrarEvento(c, estado, 'erro-ganchos', { ts, valor: falhas });
      saida.write(`ATENÇÃO: ${falhas} erro(s) dos ganchos do Claude Code durante a tarefa (veja dados/ganchos-erros.log). Registre um desvio.\n`);
    }
  } else {
    const sessoes = sessoesNoIntervalo(c, estado.inicio, ts);
    registrarEvento(c, estado, 'auditoria-sem-ia', { ts, valor: sessoes.length, detalhe: sessoes.join(' ') });
  }
  if (estado.tipo === 'tarefa') {
    const { irmao } = buscarGemeo(estado.par, estado.gemeo);
    if (tarefaConcluida(c, estado.par, irmao)) {
      const maisRapido = await perguntarOpcao(perguntador, `Qual gêmeo você acha que foi mais rápido (${estado.gemeo} ou ${irmao})? `, [estado.gemeo, irmao], { saida });
      const quanto = await perguntarNumero(perguntador, 'Quanto mais rápido, em %? ', { minimo: 0, saida });
      registrarEvento(c, estado, 'percepcao-par', { ts, valor: quanto, detalhe: `mais_rapido=${maisRapido}` });
    }
  }
  apagarEstado(c.estado);
  fazerBackup(c, ts);
  return estado;
}

export function limiteAtingido(c, estado, agoraIso) {
  const { total } = tempoAtivo(eventosDaTarefa(c, estado.par, estado.gemeo, estado.tipo), agoraIso);
  return total >= estado.limiteMin * 60;
}

export async function vigiar(c, { intervaloMs = 15_000, relogio = () => new Date(), avisar, esperar = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const inicial = lerEstado(c.estado);
  if (!inicial) return 'sem-tarefa';
  for (;;) {
    const estado = lerEstado(c.estado);
    if (!estado || estado.par !== inicial.par || estado.gemeo !== inicial.gemeo || estado.tipo !== inicial.tipo) return 'encerrada';
    if (limiteAtingido(c, estado, relogio().toISOString())) {
      avisar(estado);
      return 'limite';
    }
    await esperar(intervaloMs);
  }
}

export function iniciarAlteracao(c, { par, gemeo, ts, ambiente = '' }) {
  if (lerEstado(c.estado)) throw new Error('já existe uma tarefa em andamento');
  const { irmao, piloto } = buscarGemeo(par, gemeo);
  if (piloto) throw new Error('o piloto não tem tarefa de alteração');
  const sorteio = linhaDoSorteio(c, par);
  if (!existeRef(c.raiz, `fim-${par}`)) throw new Error(`o par ${par} ainda não foi integrado (falta a etiqueta fim-${par})`);
  if (tarefaConcluida(c, par, gemeo, 'alteracao')) throw new Error(`a alteração ${par} ${gemeo} já foi feita`);
  if (sorteio.alteracao_primeiro !== gemeo && !tarefaConcluida(c, par, irmao, 'alteracao')) throw new Error(`pela ordem sorteada, as alterações do par ${par} começam por ${sorteio.alteracao_primeiro}`);
  const fins = [gemeo, irmao].map((g) => eventosDaTarefa(c, par, g, 'tarefa').find((e) => e.evento === 'fim' || e.evento === 'limite'));
  if (fins.some((f) => !f)) throw new Error('as duas tarefas do par precisam estar encerradas');
  const fimDoPar = Math.max(...fins.map((f) => Date.parse(f.ts)));
  const dias = (Date.parse(ts) - fimDoPar) / 86_400_000;
  if (dias < INTERVALO_MINIMO_ALTERACAO_DIAS) throw new Error(`a alteração só pode começar ${INTERVALO_MINIMO_ALTERACAO_DIAS} dias depois do fim do par; faltam ${Math.ceil(INTERVALO_MINIMO_ALTERACAO_DIAS - dias)} dia(s)`);
  if (temMudancas(c.raiz, 'jogo')) throw new Error('há mudanças não commitadas em jogo/; resolva antes de começar');
  const ramo = `${par}-${gemeo}-alteracao`;
  if (existeRef(c.raiz, ramo)) throw new Error(`o ramo ${ramo} já existe`);
  criarRamo(c.raiz, ramo, 'main');
  const estado = {
    par,
    gemeo,
    tipo: 'alteracao',
    condicao: 'sem-ia',
    ramo,
    limiteMin: LIMITE_ALTERACAO_MIN,
    inicio: ts,
    pausado: false,
    entregue: false,
    rodadas: 0,
    ultimaRodadaOk: false,
    ultimaRodadaCommit: '',
  };
  gravarEstado(c.estado, estado);
  registrarEvento(c, estado, 'inicio', { ts, valor: dias.toFixed(1), detalhe: ambiente });
  return estado;
}

function errosDeGanchoDesde(c, inicioIso) {
  if (!existsSync(c.errosGanchos)) return 0;
  const inicio = Date.parse(inicioIso);
  return readFileSync(c.errosGanchos, 'utf8').split(/\r?\n/).filter((linha) => {
    const achado = /^(\d{4}-\d{2}-\d{2}T\S+) /.exec(linha);
    return achado !== null && Date.parse(achado[1]) >= inicio;
  }).length;
}
