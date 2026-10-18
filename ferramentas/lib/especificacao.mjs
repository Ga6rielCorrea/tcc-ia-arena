export const TERMOS_PROIBIDOS = ['experimento', 'bateria', 'avaliação', 'avaliacao', 'sorteio', 'tcc', 'gêmeo', 'gemeo', 'inteligência artificial', 'inteligencia artificial', 'protocolo', 'estimativa', 'pesquisa', 'alteração', 'alteracao'];

const IA_COMO_PALAVRA = /(^|[^\p{L}])ia([^\p{L}]|$)/iu;

export function termosProibidosEm(texto) {
  const minusculo = texto.toLowerCase();
  const achados = TERMOS_PROIBIDOS.filter((termo) => minusculo.includes(termo));
  if (IA_COMO_PALAVRA.test(texto)) achados.push('ia');
  return achados;
}

function dividirEmSecoes(linhas) {
  const secoes = new Map();
  let atual = null;
  for (const linha of linhas) {
    if (linha.startsWith('## ')) {
      atual = linha.slice(3).trim();
      secoes.set(atual, []);
    } else if (atual) {
      secoes.get(atual).push(linha);
    }
  }
  return secoes;
}

export function lerEspecificacao(texto) {
  const linhas = texto.split(/\r?\n/);
  const secoes = dividirEmSecoes(linhas);
  const daSecao = (nome, padrao, montar) => (secoes.get(nome) ?? []).map((linha) => padrao.exec(linha)).filter(Boolean).map(montar);
  return {
    titulo: (linhas.find((linha) => linha.startsWith('# ')) ?? '').slice(2).trim(),
    funcoes: daSecao('Interface', /^- `([A-Za-z]\w*)\(/, (m) => m[1]),
    requisitos: daSecao('Requisitos', /^(\d+)\. \*\*(.+?)\.\*\*/, (m) => ({ numero: Number(m[1]), titulo: m[2] })),
    visuais: daSecao('Conferir no navegador', /^\d+\. (.+)$/, (m) => m[1].trim()),
    cuidados: daSecao('Cuidados de interação', /^- \*\*(C\d)\*\*/, (m) => m[1]),
  };
}
