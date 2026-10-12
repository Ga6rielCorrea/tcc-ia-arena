export const TECLAS = {
  cima: ['ArrowUp', 'KeyW'],
  baixo: ['ArrowDown', 'KeyS'],
  esquerda: ['ArrowLeft', 'KeyA'],
  direita: ['ArrowRight', 'KeyD'],
  confirmar: ['Enter', 'Space'],
  voltar: ['Escape'],
};

export function criarTeclado() {
  const seguradas = new Set();
  const novas = new Set();
  return {
    pressionar(codigo) {
      if (!seguradas.has(codigo)) novas.add(codigo);
      seguradas.add(codigo);
    },
    soltar(codigo) {
      seguradas.delete(codigo);
    },
    estaPressionada(codigo) {
      return seguradas.has(codigo);
    },
    foiPressionada(codigo) {
      return novas.has(codigo);
    },
    fimDoQuadro() {
      novas.clear();
    },
    soltarTodas() {
      seguradas.clear();
      novas.clear();
    },
  };
}

export function foiPressionadaAlguma(teclado, codigos) {
  return codigos.some((c) => teclado.foiPressionada(c));
}

function algumaSegurada(teclado, codigos) {
  return codigos.some((c) => teclado.estaPressionada(c));
}

export function direcao(teclado) {
  const x = (algumaSegurada(teclado, TECLAS.direita) ? 1 : 0) - (algumaSegurada(teclado, TECLAS.esquerda) ? 1 : 0);
  const y = (algumaSegurada(teclado, TECLAS.baixo) ? 1 : 0) - (algumaSegurada(teclado, TECLAS.cima) ? 1 : 0);
  return { x, y };
}
