import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { intervalosAtivos, tempoAtivo } from './tempo.mjs';

const MINUTO_MS = 60_000;
const EVENTOS_DA_IA = new Set(['prompt', 'resposta', 'interrompida']);
const ehResultadoDeFerramenta = (registro) => registro?.type === 'user' && Array.isArray(registro.message?.content) && registro.message.content.some((bloco) => bloco?.type === 'tool_result');

export function tempoDaTarefa(eventos, limiteMin) {
  const { total, ateEntrega } = tempoAtivo(eventos);
  const encerramento = eventos.some((e) => e.evento === 'limite') ? 'limite' : eventos.some((e) => e.evento === 'fim') ? 'fim' : 'aberta';
  if (encerramento === 'limite') {
    const te = Math.min(ateEntrega === null ? limiteMin : ateEntrega / 60, limiteMin);
    return { te, tc: limiteMin - te, t: limiteMin, encerramento, minimo: true };
  }
  if (encerramento === 'aberta') return { te: Number.NaN, tc: Number.NaN, t: Number.NaN, encerramento, minimo: false };
  const t = total / 60;
  const te = ateEntrega === null ? Number.NaN : ateEntrega / 60;
  return { te, tc: t - te, t, encerramento, minimo: false };
}

export function horariosDaIa(pasta) {
  if (!existsSync(pasta)) return [];
  const horarios = [];
  for (const nome of readdirSync(pasta).sort()) {
    const arquivo = join(pasta, nome);
    if (!nome.endsWith('.jsonl') || !statSync(arquivo).isFile()) continue;
    for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
      if (!linha.trim()) continue;
      let registro;
      try {
        registro = JSON.parse(linha);
      } catch {
        continue;
      }
      const t = Date.parse(registro?.timestamp);
      if ((registro?.type === 'assistant' || ehResultadoDeFerramenta(registro)) && Number.isFinite(t)) horarios.push(t);
    }
  }
  return horarios.sort((a, b) => a - b);
}

function sobreposicao(inicio, fim, intervalos) {
  return intervalos.reduce((soma, [a, b]) => soma + Math.max(0, Math.min(fim, b) - Math.max(inicio, a)), 0);
}

export function limitarIntervalos(intervalos, limiteMs) {
  const limitados = [];
  let restante = limiteMs;
  for (const [inicio, fim] of intervalos) {
    if (restante <= 0) break;
    const duracao = Math.min(fim - inicio, restante);
    limitados.push([inicio, inicio + duracao]);
    restante -= duracao;
  }
  return limitados;
}

export function esperaDaIa(eventosIa, eventosDiario, horariosIa = [], { limiteMin = Number.POSITIVE_INFINITY } = {}) {
  const ativos = limitarIntervalos(intervalosAtivos(eventosDiario), limiteMin * MINUTO_MS);
  const entrega = eventosDiario.find((e) => e.evento === 'entrega');
  const corte = entrega ? Date.parse(entrega.ts) : Number.POSITIVE_INFINITY;
  const fimDaTarefa = ativos.length > 0 ? ativos.at(-1)[1] : Number.NEGATIVE_INFINITY;
  const ordenados = eventosIa
    .filter((e) => EVENTOS_DA_IA.has(e.evento))
    .map((e) => ({ evento: e.evento, t: Date.parse(e.ts) }))
    .sort((a, b) => a.t - b.t || Number(a.evento === 'prompt') - Number(b.evento === 'prompt'));
  let espera = 0;
  let ateEntrega = 0;
  let semMensagem = 0;
  ordenados.forEach((atual, i) => {
    if (atual.evento !== 'prompt') return;
    const proximo = ordenados[i + 1];
    let fim;
    if (proximo?.evento === 'resposta') {
      fim = proximo.t;
    } else {
      const limite = proximo ? proximo.t : fimDaTarefa;
      const mensagens = horariosIa.filter((h) => h >= atual.t && h <= limite);
      if (mensagens.length === 0) {
        semMensagem += 1;
        return;
      }
      fim = Math.max(...mensagens);
    }
    espera += sobreposicao(atual.t, fim, ativos);
    ateEntrega += sobreposicao(atual.t, Math.min(fim, corte), ativos);
  });
  return { espera: espera / MINUTO_MS, esperaAteEntrega: ateEntrega / MINUTO_MS, esperaNaCorrecao: (espera - ateEntrega) / MINUTO_MS, semMensagem };
}
