const FOLGA = 1e-9;

export function criarLaco({ passo = 1 / 60, maxPassos = 5, atualizar, desenhar } = {}) {
  let acumulado = 0;
  return {
    avancar(dtReal) {
      const dt = dtReal > 0 ? dtReal : 0;
      acumulado += dt;
      let passos = 0;
      while (acumulado + FOLGA >= passo && passos < maxPassos) {
        atualizar(passo);
        acumulado -= passo;
        passos += 1;
      }
      if (acumulado + FOLGA >= passo) acumulado = 0;
      if (acumulado < 0) acumulado = 0;
      if (desenhar) desenhar();
      return passos;
    },
  };
}
