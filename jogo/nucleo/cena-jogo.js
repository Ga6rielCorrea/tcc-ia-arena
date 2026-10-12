import { desenharMundo } from './desenho.js';
import { foiPressionadaAlguma, TECLAS } from './teclado.js';

export function criarCenaJogo(mundo, { aoPedirPausa } = {}) {
  return {
    tipo: 'jogo',
    mundo,
    atualizar(dt, teclado) {
      if (aoPedirPausa && foiPressionadaAlguma(teclado, TECLAS.voltar) && aoPedirPausa() !== false) return;
      mundo.atualizar(dt, teclado);
    },
    desenhar(ctx) {
      desenharMundo(ctx, mundo);
    },
  };
}
