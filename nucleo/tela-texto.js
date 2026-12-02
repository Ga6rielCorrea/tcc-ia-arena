import { CORES, limpar, texto } from './desenho.js';
import { foiPressionadaAlguma, TECLAS } from './teclado.js';

export function criarTelaTexto({ titulo, linhas = [], aoVoltar } = {}) {
  return {
    tipo: 'tela-texto',
    titulo,
    linhas,
    atualizar(dt, teclado) {
      if (foiPressionadaAlguma(teclado, [...TECLAS.confirmar, ...TECLAS.voltar])) aoVoltar?.();
    },
    desenhar(ctx) {
      const largura = ctx.canvas.width;
      const altura = ctx.canvas.height;
      limpar(ctx, largura, altura);
      texto(ctx, titulo, largura / 2, 60, { tamanho: 28, alinhamento: 'center', cor: CORES.destaque });
      linhas.forEach((linha, i) => texto(ctx, linha, largura / 2, 130 + i * 26, { alinhamento: 'center' }));
      texto(ctx, 'Enter ou Esc para voltar', largura / 2, altura - 50, { tamanho: 14, alinhamento: 'center', cor: CORES.apagado });
    },
  };
}
