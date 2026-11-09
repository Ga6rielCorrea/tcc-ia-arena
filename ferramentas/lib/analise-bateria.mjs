const PREFIXO = /^([RA]\d+(?:\.\d+)?) - /;

export function codigoDoItem(item) {
  return PREFIXO.exec(item)?.[1] ?? item;
}

const rodadaDe = (linha) => Number(linha.rodada);
const ultimaRodada = (linhas) => linhas.reduce((maior, l) => Math.max(maior, rodadaDe(l)), 0);

function linhasDaTarefa(avaliacoes, par, gemeo, tipo) {
  return avaliacoes.filter((a) => a.par === par && a.gemeo === gemeo && a.tipo === tipo);
}

export function bateriaDaTarefa(avaliacoes, { par, gemeo, tipo }) {
  const linhas = linhasDaTarefa(avaliacoes, par, gemeo, tipo);
  const primeira = linhas.filter((l) => rodadaDe(l) === 1);
  const aprovadosNaEntrega = primeira.filter((l) => l.resultado === 'ok').length;
  const atendimento = new Map();
  for (const l of primeira) {
    if (l.categoria !== 'auto') continue;
    const requisito = /^R(\d+)/.exec(codigoDoItem(l.item))?.[1];
    if (requisito === undefined) continue;
    atendimento.set(requisito, (atendimento.get(requisito) ?? true) && l.resultado === 'ok');
  }
  const requisitos = atendimento.size;
  const requisitosAtendidos = [...atendimento.values()].filter(Boolean).length;
  return {
    rodadas: ultimaRodada(linhas),
    itens: primeira.length,
    aprovadosNaEntrega,
    acertoNaEntrega: primeira.length > 0 ? aprovadosNaEntrega / primeira.length : Number.NaN,
    requisitos,
    requisitosAtendidos,
    completude: requisitos > 0 ? requisitosAtendidos / requisitos : Number.NaN,
  };
}

export function regressoesDaAlteracao(avaliacoes, { par, gemeo }) {
  const tarefa = linhasDaTarefa(avaliacoes, par, gemeo, 'tarefa');
  const ultima = ultimaRodada(tarefa);
  const passavam = new Set(tarefa.filter((l) => rodadaDe(l) === ultima && l.resultado === 'ok').map((l) => codigoDoItem(l.item)));
  return linhasDaTarefa(avaliacoes, par, gemeo, 'alteracao')
    .filter((l) => rodadaDe(l) === 1 && l.categoria === 'auto' && l.resultado === 'falha')
    .map((l) => codigoDoItem(l.item))
    .filter((codigo) => codigo.startsWith('R') && passavam.has(codigo));
}
