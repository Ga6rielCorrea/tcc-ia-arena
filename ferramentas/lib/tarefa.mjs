import { buscarGemeo } from '../pares.mjs';
import { commitarPendencias } from './commits.mjs';
import { anexarCsv, lerCsv } from './csv.mjs';
import { gravarEstado, lerEstado } from './estado.mjs';
import { criarRamo, existeRef, temMudancas } from './git.mjs';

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
  const linha = lerCsv(c.sorteio).find((l) => l.par === par);
  if (!linha) throw new Error(`o par ${par} não está em dados/sorteio.csv (o sorteio já foi feito?)`);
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
  const { irmao } = buscarGemeo(par, gemeo);
  const sorteio = linhaDoSorteio(c, par);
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
