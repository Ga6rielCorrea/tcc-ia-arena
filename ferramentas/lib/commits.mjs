import { anexarCsv, lerCsv } from './csv.mjs';
import { AUTOR_IA, commitarCaminho } from './git.mjs';

export const COLUNAS_EVENTOS_IA = ['ts', 'par', 'gemeo', 'tipo', 'evento', 'n', 'commit', 'sessao', 'transcricao', 'detalhe'];

export function registrarEventoIa(c, estado, { ts, evento, n = '', commit = '', sessao = '', transcricao = '', detalhe = '' }) {
  anexarCsv(c.eventosIa, COLUNAS_EVENTOS_IA, { ts, par: estado.par, gemeo: estado.gemeo, tipo: estado.tipo, evento, n, commit, sessao, transcricao, detalhe });
}

export function eventosIaDaTarefa(c, estado) {
  return lerCsv(c.eventosIa).filter((e) => e.par === estado.par && e.gemeo === estado.gemeo && e.tipo === estado.tipo);
}

export function promptSemResposta(c, estado) {
  const relevantes = eventosIaDaTarefa(c, estado).filter((e) => ['prompt', 'resposta', 'interrompida'].includes(e.evento));
  return relevantes.length > 0 && relevantes[relevantes.length - 1].evento === 'prompt';
}

export function alvoDaTarefa(estado) {
  return `${estado.par}-${estado.gemeo}${estado.tipo === 'alteracao' ? '-alteracao' : ''}`;
}

export function commitarPendencias(c, estado, rotulo, { ts = new Date().toISOString() } = {}) {
  const alvo = alvoDaTarefa(estado);
  if (estado.condicao === 'ia' && promptSemResposta(c, estado)) {
    const n = eventosIaDaTarefa(c, estado).filter((e) => e.evento === 'prompt').length;
    const commit = commitarCaminho(c.raiz, 'jogo', `ia-interrompida: ${rotulo} ${alvo}`, { autor: AUTOR_IA });
    registrarEventoIa(c, estado, { ts, evento: 'interrompida', n, commit: commit ?? '' });
    return { commit, origem: 'ia-interrompida' };
  }
  const prefixo = estado.condicao === 'ia' ? 'manual: ' : '';
  return { commit: commitarCaminho(c.raiz, 'jogo', `${prefixo}${rotulo} ${alvo}`), origem: 'manual' };
}
