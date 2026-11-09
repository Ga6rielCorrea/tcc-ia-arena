const EVENTOS_DE_TEMPO = new Set(['inicio', 'pausa', 'volta', 'entrega', 'fim', 'limite']);

export function tempoAtivo(eventos, agoraIso = null) {
  const ordenados = eventos
    .filter((e) => EVENTOS_DE_TEMPO.has(e.evento))
    .sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  let ativoMs = 0;
  let ultimo = null;
  let pausado = false;
  let ateEntregaMs = null;
  let encerrada = false;
  for (const e of ordenados) {
    const t = Date.parse(e.ts);
    if (e.evento === 'inicio') {
      ultimo = t;
      pausado = false;
      continue;
    }
    if (ultimo === null) continue;
    if (!pausado) ativoMs += t - ultimo;
    ultimo = t;
    if (e.evento === 'pausa') pausado = true;
    if (e.evento === 'volta') pausado = false;
    if (e.evento === 'entrega' && ateEntregaMs === null) ateEntregaMs = ativoMs;
    if (e.evento === 'fim' || e.evento === 'limite') {
      encerrada = true;
      break;
    }
  }
  if (!encerrada && agoraIso !== null && ultimo !== null && !pausado) ativoMs += Math.max(0, Date.parse(agoraIso) - ultimo);
  const total = ativoMs / 1000;
  const ateEntrega = ateEntregaMs === null ? null : ateEntregaMs / 1000;
  return { total, ateEntrega, correcao: ateEntrega === null ? null : total - ateEntrega, encerrada, pausado };
}

export function intervalosAtivos(eventos) {
  const ordenados = eventos
    .filter((e) => EVENTOS_DE_TEMPO.has(e.evento))
    .sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  const intervalos = [];
  let ultimo = null;
  let pausado = false;
  for (const e of ordenados) {
    const t = Date.parse(e.ts);
    if (e.evento === 'inicio') {
      ultimo = t;
      pausado = false;
      continue;
    }
    if (ultimo === null) continue;
    if (!pausado && t > ultimo) {
      const anterior = intervalos.at(-1);
      if (anterior && anterior[1] === ultimo) anterior[1] = t;
      else intervalos.push([ultimo, t]);
    }
    ultimo = t;
    if (e.evento === 'pausa') pausado = true;
    if (e.evento === 'volta') pausado = false;
    if (e.evento === 'fim' || e.evento === 'limite') break;
  }
  return intervalos;
}
