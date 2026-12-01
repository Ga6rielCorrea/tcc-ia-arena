export const TAMANHO_BLOCO = 32;

export const SALA_PADRAO = [
  '####################',
  '#J.....i......i....#',
  '#..................#',
  '#...####....####...#',
  '#...#..........#...#',
  '#...#....i.....#...#',
  '#..................#',
  '#.i......##......i.#',
  '#........##........#',
  '#..................#',
  '#...#..........#...#',
  '#...#....i.....#...#',
  '#...####....####...#',
  '#.i..............i.#',
  '####################',
];

export const SALA_DO_JOGO = [
  '####################',
  '#J.....i......i....#',
  '#............##....#',
  '#...####....#..#...#',
  '#...#........#.#...#',
  '#...#....i.....#...#',
  '#..................#',
  '#.i......##......i.#',
  '#........##........#',
  '#..................#',
  '#...#........#.#...#',
  '#...#....i..#..#...#',
  '#...####....####...#',
  '#.i..............i.#',
  '####################',
];

export function criarSala(linhas = SALA_PADRAO) {
  if (!Array.isArray(linhas) || linhas.length === 0) throw new Error('mapa vazio');
  const colunas = linhas[0].length;
  if (linhas.some((l) => l.length !== colunas)) throw new Error('todas as linhas do mapa precisam ter o mesmo tamanho');
  const paredes = [];
  const marcadores = {};
  linhas.forEach((textoDaLinha, linha) => {
    [...textoDaLinha].forEach((caractere, coluna) => {
      const x = coluna * TAMANHO_BLOCO;
      const y = linha * TAMANHO_BLOCO;
      if (caractere === '#') paredes.push({ x, y, largura: TAMANHO_BLOCO, altura: TAMANHO_BLOCO });
      else if (caractere !== '.') (marcadores[caractere] ??= []).push({ x, y, coluna, linha });
    });
  });
  return {
    colunas,
    linhas: linhas.length,
    larguraPx: colunas * TAMANHO_BLOCO,
    alturaPx: linhas.length * TAMANHO_BLOCO,
    paredes,
    pontos(marcador) {
      return (marcadores[marcador] ?? []).map((p) => ({ ...p }));
    },
    ehParede(coluna, linha) {
      return linhas[linha]?.[coluna] === '#';
    },
  };
}
